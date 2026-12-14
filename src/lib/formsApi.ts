import { supabase } from './supabase';
import type { FormDoc, FormRow, PublicForm, ResponseRow, Answers } from '../types/form';
import { normalizeDoc } from './defaults';
import { newSlug, randomId } from './id';

/** All database calls in one place. Each throws on error; callers show a toast. */

const LIST_COLUMNS = 'id, owner_id, title, slug, status, doc, published_doc, published_at, view_count, start_count, response_count, created_at, updated_at';

function fix(row: FormRow): FormRow {
  return { ...row, doc: normalizeDoc(row.doc, row.title), published_doc: row.published_doc ? normalizeDoc(row.published_doc, row.title) : null };
}

export async function listForms(): Promise<FormRow[]> {
  const { data, error } = await supabase.from('forms').select(LIST_COLUMNS).order('updated_at', { ascending: false });
  if (error) throw error;
  return (data as FormRow[]).map(fix);
}

export async function getForm(id: string): Promise<FormRow | null> {
  const { data, error } = await supabase.from('forms').select(LIST_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? fix(data as FormRow) : null;
}

/** Create a form; retries with a new slug in the unlikely case of a clash. */
export async function createForm(ownerId: string, doc: FormDoc): Promise<FormRow> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.from('forms')
      .insert({ owner_id: ownerId, title: doc.title, slug: newSlug(), doc, status: 'draft' })
      .select(LIST_COLUMNS).single();
    if (!error) return fix(data as FormRow);
    if (!/duplicate key/i.test(error.message)) throw error;
  }
  throw new Error('Could not create the form. Try again.');
}

export async function duplicateForm(ownerId: string, f: FormRow): Promise<FormRow> {
  const doc: FormDoc = JSON.parse(JSON.stringify(f.doc));
  doc.title = `${f.title} (copy)`;
  // New ids for questions keep copies independent; logic targets are remapped.
  const map = new Map<string, string>();
  doc.questions.forEach((q) => { const n = randomId(8); map.set(q.id, n); q.id = n; });
  doc.questions.forEach((q) => q.logic?.forEach((r) => { if (map.has(r.target)) r.target = map.get(r.target)!; }));
  return createForm(ownerId, doc);
}

export async function saveDraft(id: string, doc: FormDoc): Promise<void> {
  const { error } = await supabase.from('forms').update({ doc, title: doc.title }).eq('id', id);
  if (error) throw error;
}

export async function renameForm(f: FormRow, title: string): Promise<void> {
  const doc = { ...f.doc, title };
  const update: Record<string, unknown> = { title, doc };
  if (f.published_doc) update.published_doc = { ...f.published_doc, title };
  const { error } = await supabase.from('forms').update(update).eq('id', f.id);
  if (error) throw error;
}

export async function publishForm(id: string, doc: FormDoc): Promise<FormRow> {
  const { data, error } = await supabase.from('forms')
    .update({ doc, title: doc.title, published_doc: doc, status: 'published', published_at: new Date().toISOString() })
    .eq('id', id).select(LIST_COLUMNS).single();
  if (error) throw error;
  return fix(data as FormRow);
}

export async function setStatus(id: string, status: 'draft' | 'published' | 'closed'): Promise<void> {
  const { error } = await supabase.from('forms').update({ status }).eq('id', id);
  if (error) throw error;
}

/** Remove a form's uploaded answer files (storage is not cleaned up by the database cascade). */
async function removeFormFiles(id: string) {
  const { data: folders } = await supabase.storage.from('response-files').list(id, { limit: 1000 });
  if (!folders?.length) return;
  const paths: string[] = [];
  for (const folder of folders) {
    const { data: inner } = await supabase.storage.from('response-files').list(`${id}/${folder.name}`);
    inner?.forEach((f) => paths.push(`${id}/${folder.name}/${f.name}`));
  }
  if (paths.length) await supabase.storage.from('response-files').remove(paths);
}

export async function deleteForm(id: string): Promise<void> {
  await removeFormFiles(id).catch(() => undefined);
  const { error } = await supabase.from('forms').delete().eq('id', id);
  if (error) throw error;
}

/** Delete the signed-in user's files, then the account itself (forms and responses go with it). */
export async function deleteMyAccount(userId: string): Promise<void> {
  const { data: forms } = await supabase.from('forms').select('id');
  for (const f of forms ?? []) await removeFormFiles(f.id).catch(() => undefined);
  const { data: images } = await supabase.storage.from('form-assets').list(userId, { limit: 1000 });
  if (images?.length) await supabase.storage.from('form-assets').remove(images.map((i) => `${userId}/${i.name}`)).catch(() => undefined);
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}

export async function listResponses(formId: string): Promise<ResponseRow[]> {
  // Supabase returns at most 1,000 rows per request, so page through them.
  const all: ResponseRow[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('responses').select('*').eq('form_id', formId)
      .order('created_at', { ascending: false }).range(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...(data as ResponseRow[]));
    if (!data || data.length < PAGE) break;
  }
  return all;
}

export async function deleteResponses(ids: string[]): Promise<void> {
  const { error } = await supabase.from('responses').delete().in('id', ids);
  if (error) throw error;
}

export async function getPublicForm(slug: string): Promise<PublicForm | null> {
  const { data, error } = await supabase.rpc('get_public_form', { p_slug: slug });
  if (error) throw error;
  const row = (data as PublicForm[] | null)?.[0];
  return row ? { ...row, doc: normalizeDoc(row.doc, row.title) } : null;
}

export async function trackEvent(formId: string, kind: 'view' | 'start') {
  // Count each browser once per form per session.
  const k = `formivo.${kind}.${formId}`;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch { /* ignore */ }
  await supabase.rpc('track_form_event', { p_form_id: formId, p_kind: kind });
}

export async function submitResponse(formId: string, answers: Answers, durationMs: number): Promise<void> {
  // No .select() here: visitors may add a response but never read one back.
  const { error } = await supabase.from('responses').insert({
    form_id: formId, answers, completed: true, user_agent: navigator.userAgent.slice(0, 500), duration_ms: Math.round(durationMs),
  });
  if (error) throw error;
}

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function uploadAnswerFile(formId: string, file: File) {
  const clean = file.name.replace(/[^\w.\- ]+/g, '').slice(-100) || 'file';
  const path = `${formId}/${crypto.randomUUID()}/${clean}`;
  const { error } = await supabase.storage.from('response-files').upload(path, file, { contentType: file.type || 'application/octet-stream' });
  if (error) throw error;
  return { path, name: file.name, size: file.size, type: file.type };
}

export async function signedFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('response-files').createSignedUrl(path, 60 * 10);
  if (error) throw error;
  return data.signedUrl;
}

export async function uploadFormImage(userId: string, file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('form-assets').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('form-assets').getPublicUrl(path).data.publicUrl;
}
