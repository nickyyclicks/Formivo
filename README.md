# Formivo

Free forms and surveys: unlimited forms, unlimited responses, paid for by ads.

This guide takes you from zero to a live website in about 30 minutes. You don't need to know how to code. Follow the steps in order.

**What you need**
- A free **GitHub** account (github.com): stores the code and builds the website.
- A free **Supabase** account (supabase.com): the database, logins and file storage.
- Your **Hostinger** hosting (shared hosting is fine).
- Later, optionally: a **Google AdSense** account for the ads.

---

## Step 1. Put the code on GitHub

1. Go to github.com, click **+** (top right) → **New repository**.
2. Name it `formivo`. Choose **Private**. Don't tick any of the "Add a README" boxes. Click **Create repository**.
3. Upload the code to it. The easiest way: on the empty repository page, click **uploading an existing file**, then drag in **everything inside this folder**, including the hidden `.github` folder (see the tip below). Click **Commit changes**.

> **Tip: hidden folders.** The `.github` folder holds the automatic build. On a Mac press `Cmd + Shift + .` in Finder to see hidden folders; on Windows, in File Explorer choose **View → Show → Hidden items**. If the upload page won't accept the folder, ask whoever helps you to push the code with Git instead.

The branch must be called **main** (GitHub uses that name by default).

## Step 2. Create the Supabase project

1. Go to supabase.com → **New project**.
2. Name: `formivo`. Pick a strong database password and save it somewhere safe.
3. **Region: choose an EU region, like Frankfurt (eu-central-1)**. This keeps your users' data in Europe, which matters for the GDPR.
4. Click **Create new project** and wait a minute until it's ready.

### Run the database script

1. In your Supabase project, click **SQL Editor** in the left menu → **New query**.
2. Open the file `supabase/schema.sql` from this project in a text editor, select everything, copy it, and paste it into the Supabase editor.
3. Click **Run** (bottom right). You should see "Success. No rows returned".

That created the tables, the security rules (who may see what) and two storage buckets for uploaded files. Running it again later is safe.

### Set up logins

1. In Supabase, go to **Authentication → URL Configuration**.
2. **Site URL**: your website address, for example `https://formivo.nl`.
3. Under **Redirect URLs**, click **Add URL** and add:
   - `https://formivo.nl/**` (your own address with `/**` at the end)
   - `http://localhost:5173/**` (for trying it on your own computer)
4. Click **Save**.

Supabase sends login emails itself, but only a few per hour on the free plan. Before you launch, connect your own email sender: **Authentication → Emails → SMTP Settings** (your Hostinger email works, or a service like Brevo).

### Find your two keys

Go to **Project Settings → API** (or **Data API**). You need:
- **Project URL**, like `https://abcdefgh.supabase.co`
- **anon public** key (a long text starting with `eyJ`, or `sb_publishable_…`)

The anon key is safe to use in a website: the security rules from the script protect the data. **Never** use the `service_role` key anywhere in this project.

## Step 3. Add the keys to GitHub

1. In your GitHub repository: **Settings → Secrets and variables → Actions → New repository secret**.
2. Add these, one at a time (name exactly as written):

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon public key |
| `VITE_SITE_URL` | Your website address, like `https://formivo.nl` (no slash at the end) |

Optional, for ads (you can add these later, see step 6):

| Name | Value |
| --- | --- |
| `VITE_ADSENSE_CLIENT` | Your AdSense publisher id, like `ca-pub-1234567890123456` |
| `VITE_ADSENSE_SLOT_DASHBOARD` | Ad unit id for the dashboard |
| `VITE_ADSENSE_SLOT_SUMMARY` | Ad unit id for the response summary |
| `VITE_ADSENSE_SLOT_THANKYOU` | Ad unit id for the thank-you screen |

3. Start a build: go to the **Actions** tab → **Build and deploy** → **Run workflow**. (It also runs by itself every time something changes on `main`.)
4. Wait for the green tick (about a minute). You now have a branch called **deploy** with the finished website in it.

If it turns red, click it to read the message. Most often a secret name is misspelled.

## Step 4. Connect Hostinger

1. Log in to Hostinger → **Websites** → your site → **Dashboard**.
2. Search for **Git** (under Advanced) and open it.
3. **Repository**: your repository's address, like `https://github.com/your-name/formivo.git`. For a private repository, Hostinger shows an **SSH key**: copy it, then in GitHub go to the repository → **Settings → Deploy keys → Add deploy key**, paste it, and save. Then use the SSH address instead: `git@github.com:your-name/formivo.git`.
4. **Branch**: `deploy`
5. **Install path**: leave empty (so it goes into `public_html`). If Hostinger says the folder isn't empty, first delete the default files in `public_html` with the File Manager.
6. Click **Create**, then **Deploy**.
7. Turn on **Auto deployment** and copy the **webhook URL** it shows. In GitHub: **Settings → Webhooks → Add webhook**, paste it as the Payload URL, and save. Now every build goes live by itself.

Open your website. You should see the Formivo home page. Sign up, check your email, and make your first form.

Make sure SSL is on: Hostinger → **Security → SSL**. The included `.htaccess` file sends everyone to `https://` and makes links like `/f/abc123` work.

## Step 5. Try it on your own computer (optional)

You need Node.js 20 or newer (nodejs.org). Then, in a terminal inside this folder:

```bash
npm install
```

Copy `.env.example` to a new file called `.env` and fill in your Supabase URL and anon key. Then:

```bash
npm run dev
```

Open http://localhost:5173. To check that everything builds without errors:

```bash
npm run build
```

## Step 6. Ads with Google AdSense (when you're ready)

1. Sign up at adsense.google.com and add your website. Google reviews it (this can take days or weeks). It helps to have real content and the privacy policy filled in.
2. **EU rule:** Google requires a consent message from a Google-certified consent tool (CMP) for visitors in Europe. The cookie banner in Formivo already waits for consent before loading any ad, but Google may still ask you to turn on its own message: AdSense → **Privacy & messaging → European regulations**. Turn it on there if AdSense asks you to.
3. Create three **display ad units** (Ads → By ad unit) and copy their ids (the `data-ad-slot` numbers).
4. Add `VITE_ADSENSE_CLIENT` and the three slot secrets in GitHub (step 3) and run the workflow again.
5. Create a file called `ads.txt` in the `public` folder with the line AdSense gives you, then upload it to GitHub.

Ads only show after a visitor clicks **Accept all** (or allows Advertising), and only on the dashboard, the response summary and the thank-you screen. Never while someone fills in a form.

## Before you launch: checklist

- [ ] Fill in the privacy policy and terms: open `src/pages/Legal.tsx` and replace everything in `[square brackets]`. Have them checked by someone who knows Dutch law.
- [ ] Your own email sender in Supabase (step 2), so login emails arrive reliably.
- [ ] In Supabase, **Authentication → Providers → Email**: keep **Confirm email** on.
- [ ] Try the whole flow once: sign up, make a form, publish, fill it in on your phone, look at the responses, export the CSV.

## How it fits together

```
src/
  pages/            one file per page (Landing, Dashboard, Builder, PublicForm, Account, Legal…)
  components/       shared pieces
    runtime/        the form as respondents see it (used by public forms, preview and the landing demo)
    responses/      summary charts, table and side sheet
    ui/             dialog, menu, field, empty states…
  lib/              logic without screens: database calls, form logic, themes, CSV, spam checks
  hooks/            login state, toasts, theme
  types/            the shape of a form, question and response
  styles/           design tokens and components from the design pack (don't edit by hand)
supabase/schema.sql database tables, security rules and storage
public/             files copied as they are (logo, icons, .htaccess)
DESIGN.md           every visual rule. Read it before changing anything you can see.
```

**Data in short.** Each form has a `doc` (the draft you edit, saved automatically) and a `published_doc` (what people see). **Publish changes** copies the draft to the live version. Answers go into `responses`. Visitors can add answers to open forms but can never read them; only the form's owner can.

## Good to know

- **Social previews.** The site is made of static files, so link previews in WhatsApp, LinkedIn and similar apps show the general Formivo title and image, not each form's own title. Showing per-form previews needs a small server function; ask a developer if you want that later.
- **Spam protection** has three layers in the browser (a hidden trap field, a minimum time, and a per-browser limit) and one in the database (at most 30 responses per form per minute).
- **Uploads** are limited to 5 MB per file. Answer files are private: only the form owner can open them, through a link that works for 10 minutes.
