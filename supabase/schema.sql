-- =====================================================================
-- Formivo database schema
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run again: it only creates what is missing and replaces
-- functions and policies.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

-- One row per user, created automatically when someone signs up.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  display_name text,
  theme       text not null default 'system' check (theme in ('system', 'light', 'dark')),
  onboarded   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- A form. "doc" is the draft the creator edits (questions, welcome and thank-you
-- screens, settings, theme). "published_doc" is the copy people see at /f/:slug.
-- "Publish changes" copies doc → published_doc.
create table if not exists public.forms (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references auth.users (id) on delete cascade,
  title          text not null default 'Untitled form' check (char_length(title) <= 200),
  slug           text not null unique check (slug ~ '^[a-z0-9]{6,16}$'),
  status         text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  doc            jsonb not null default '{}'::jsonb,
  published_doc  jsonb,
  published_at   timestamptz,
  -- Counters, kept up to date by the functions and triggers below.
  view_count     integer not null default 0,
  start_count    integer not null default 0,
  response_count integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists forms_owner_idx on public.forms (owner_id, updated_at desc);

-- One row per submitted answer set.
create table if not exists public.responses (
  id          uuid primary key default gen_random_uuid(),
  form_id     uuid not null references public.forms (id) on delete cascade,
  answers     jsonb not null default '{}'::jsonb,
  completed   boolean not null default true,
  user_agent  text check (char_length(user_agent) <= 512),
  duration_ms integer,
  created_at  timestamptz not null default now(),
  constraint answers_size check (pg_column_size(answers) < 200000)
);
create index if not exists responses_form_idx on public.responses (form_id, created_at desc);

-- ---------------------------------------------------------------------
-- 2. Helper functions and triggers
-- ---------------------------------------------------------------------

-- Keep forms.updated_at fresh on every edit.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists forms_touch on public.forms;
create trigger forms_touch before update of title, doc, published_doc, status on public.forms
  for each row execute function public.touch_updated_at();

-- Create a profile when a user signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Is this form accepting responses right now? Checks status, the close date and
-- the response limit from the published settings.
create or replace function public.form_is_open(f public.forms) returns boolean
language sql stable as $$
  select f.status = 'published'
     and f.published_doc is not null
     and (
       coalesce(f.published_doc #>> '{settings,closeAt}', '') = ''
       or (f.published_doc #>> '{settings,closeAt}')::timestamptz > now()
     )
     and (
       coalesce(f.published_doc #>> '{settings,maxResponses}', '') = ''
       or f.response_count < (f.published_doc #>> '{settings,maxResponses}')::int
     );
$$;

-- Used by the insert policy on responses (runs with owner rights so anonymous
-- visitors never need to read the forms table directly).
create or replace function public.can_submit(p_form_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public.form_is_open(f) from public.forms f where f.id = p_form_id), false);
$$;

-- Count responses on the form row (insert and delete).
create or replace function public.count_responses() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.forms set response_count = response_count + 1 where id = new.form_id;
  elsif tg_op = 'DELETE' then
    update public.forms set response_count = greatest(response_count - 1, 0) where id = old.form_id;
  end if;
  return null;
end $$;

drop trigger if exists responses_count on public.responses;
create trigger responses_count after insert or delete on public.responses
  for each row execute function public.count_responses();

-- Simple server-side flood guard: at most 30 responses per form per minute.
create or replace function public.limit_response_rate() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.responses
        where form_id = new.form_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Too many responses right now. Please wait a moment and try again.';
  end if;
  return new;
end $$;

drop trigger if exists responses_rate on public.responses;
create trigger responses_rate before insert on public.responses
  for each row execute function public.limit_response_rate();

-- Public read of one form by its slug. Returns only what a visitor needs,
-- never the creator's draft or anything else.
create or replace function public.get_public_form(p_slug text)
returns table (id uuid, slug text, title text, status text, is_open boolean, doc jsonb)
language sql stable security definer set search_path = public as $$
  select f.id, f.slug, coalesce(f.published_doc ->> 'title', f.title), f.status,
         public.form_is_open(f), f.published_doc
  from public.forms f
  where f.slug = lower(p_slug)
    and f.status in ('published', 'closed')
    and f.published_doc is not null;
$$;

-- Funnel counters: 'view' when the form opens, 'start' on the first answer.
create or replace function public.track_form_event(p_form_id uuid, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_kind = 'view' then
    update public.forms set view_count = view_count + 1 where id = p_form_id and status = 'published';
  elsif p_kind = 'start' then
    update public.forms set start_count = start_count + 1 where id = p_form_id and status = 'published';
  end if;
end $$;

-- Lets a signed-in user delete their own account (forms, responses and files go with it).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  -- Uploaded files are removed by the app (through the Storage API) just before this runs.
  delete from auth.users where id = uid;
end $$;

-- Only signed-in users may delete their own account; visitors may call the public ones.
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.get_public_form(text) to anon, authenticated;
grant execute on function public.track_form_event(uuid, text) to anon, authenticated;
grant execute on function public.can_submit(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles  enable row level security;
alter table public.forms     enable row level security;
alter table public.responses enable row level security;

-- Profiles: you see and edit only your own.
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Forms: owners fully manage their own. Visitors read published forms only
-- through get_public_form(), so there is no public select policy here.
drop policy if exists "forms: owner select" on public.forms;
create policy "forms: owner select" on public.forms for select to authenticated using (owner_id = auth.uid());
drop policy if exists "forms: owner insert" on public.forms;
create policy "forms: owner insert" on public.forms for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "forms: owner update" on public.forms;
create policy "forms: owner update" on public.forms for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "forms: owner delete" on public.forms;
create policy "forms: owner delete" on public.forms for delete to authenticated using (owner_id = auth.uid());

-- Counters can't be faked by the owner either: only the functions above
-- (which run as the database owner) may change them.
create or replace function public.protect_counters() returns trigger
language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.view_count := old.view_count;
    new.start_count := old.start_count;
    new.response_count := old.response_count;
  end if;
  return new;
end $$;

drop trigger if exists forms_protect_counters on public.forms;
create trigger forms_protect_counters before update on public.forms
  for each row execute function public.protect_counters();

-- Responses: anyone may add one to an open form; only the form owner may read or delete.
drop policy if exists "responses: anyone insert into open forms" on public.responses;
create policy "responses: anyone insert into open forms" on public.responses for insert to anon, authenticated
  with check (public.can_submit(form_id));
drop policy if exists "responses: owner select" on public.responses;
create policy "responses: owner select" on public.responses for select to authenticated
  using (exists (select 1 from public.forms f where f.id = form_id and f.owner_id = auth.uid()));
drop policy if exists "responses: owner delete" on public.responses;
create policy "responses: owner delete" on public.responses for delete to authenticated
  using (exists (select 1 from public.forms f where f.id = form_id and f.owner_id = auth.uid()));

-- ---------------------------------------------------------------------
-- 4. Storage (files up to 5 MB)
-- ---------------------------------------------------------------------
-- form-assets: creators' images (form backgrounds). Public to view.
--   Path: <user id>/<file>
-- response-files: files people upload as an answer. Private: only the form owner can open them.
--   Path: <form id>/<random>/<file>
insert into storage.buckets (id, name, public, file_size_limit)
values ('form-assets', 'form-assets', true, 5242880)
on conflict (id) do update set public = true, file_size_limit = 5242880;

insert into storage.buckets (id, name, public, file_size_limit)
values ('response-files', 'response-files', false, 5242880)
on conflict (id) do update set public = false, file_size_limit = 5242880;

drop policy if exists "form-assets: owner upload" on storage.objects;
create policy "form-assets: owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'form-assets' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "form-assets: owner update" on storage.objects;
create policy "form-assets: owner update" on storage.objects for update to authenticated
  using (bucket_id = 'form-assets' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "form-assets: owner delete" on storage.objects;
create policy "form-assets: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'form-assets' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "form-assets: public read" on storage.objects;
create policy "form-assets: public read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'form-assets');

drop policy if exists "response-files: upload to open forms" on storage.objects;
create policy "response-files: upload to open forms" on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'response-files'
    and public.can_submit(((storage.foldername(name))[1])::uuid)
  );
drop policy if exists "response-files: owner read" on storage.objects;
create policy "response-files: owner read" on storage.objects for select to authenticated
  using (
    bucket_id = 'response-files'
    and exists (select 1 from public.forms f
                where f.id::text = (storage.foldername(name))[1] and f.owner_id = auth.uid())
  );
drop policy if exists "response-files: owner delete" on storage.objects;
create policy "response-files: owner delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'response-files'
    and exists (select 1 from public.forms f
                where f.id::text = (storage.foldername(name))[1] and f.owner_id = auth.uid())
  );

-- Hardening: fixed search_path, and trigger-only functions are not callable through the API.
alter function public.touch_updated_at() set search_path = public;
alter function public.form_is_open(public.forms) set search_path = public;
alter function public.protect_counters() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.count_responses() from public, anon, authenticated;
revoke execute on function public.limit_response_rate() from public, anon, authenticated;

-- Table permissions for the website (newer Supabase projects don't add these automatically).
-- Row level security above still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated, service_role;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.forms to authenticated;
grant insert on public.responses to anon, authenticated;
grant select, delete on public.responses to authenticated;
grant all on public.profiles, public.forms, public.responses to service_role;
