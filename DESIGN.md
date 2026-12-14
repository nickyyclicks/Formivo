# DESIGN.md: Formivo

This file holds every visual and UX rule for Formivo. Build only from these tokens and classes. Don't invent colours, fonts, radii, shadows or one-off styles. The reference screens are in `screens/`. The full brand book with live component previews is the Formivo Design System artifact: https://claude.ai/artifact/VA2fDCAz8Z4p5gBM87FqXu

**Feel:** colourful, friendly, calm and quick. The six bold colours carry meaning: each one is a question type. The surfaces around them stay quiet: cool grey canvas, white cards and black pill buttons.

**Signature: the field stack.** Stacked pills (answer fields) and dots (choices), each in its question-type colour. You'll find it in the logo, the dashboard form cards, the templates, the patterns and the empty states.

---

## 1. Setup (Vite + React + TypeScript + Tailwind)

1. Copy `tokens.css` and `components.css` to `src/styles/`. In `src/index.css`, in this order:
   ```css
   @import "./styles/tokens.css";
   @import "./styles/components.css";   /* its first line @imports the Google Fonts */
   @tailwind base; @tailwind components; @tailwind utilities;
   ```
2. `tailwind.config.ts`: `presets: [require('./tailwind.preset.cjs')]`. The preset **replaces** Tailwind's colours, radii and font families with the token names. That leaves you with only `bg-canvas`, `text-ink`, `bg-blue-tint`, `text-blue-deep`, `rounded-card`, `font-display`, `text-display-m`, `shadow-float` and the rest, so the default palette can't creep in.
3. Fonts: Bricolage Grotesque (display, 500–800 with optical size) and Onest (UI, 400–700). Both load through the `@import` at the top of `components.css`. Add `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` to `index.html`.
4. Icons: `lucide-react`, `strokeWidth={1.75}`, size 18 in buttons, 16 in chips, 20 in nav.
5. Brand files: copy `brand/*` to `public/brand/`. In `index.html`:
   - `<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">`
   - `<link rel="icon" href="/brand/favicon-32.png" sizes="32x32">`
   - `<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">`
   - `og:image` = `/brand/og-image.png` (1200×630), `twitter:card` = `summary_large_image`
6. Theme: light and dark come from `prefers-color-scheme`. Put `data-theme="light"` or `"dark"` on `<html>` to force one (an Account setting: System, Light, Dark). Public forms set their own theme (§8).
7. Use the `fv-*` classes from `components.css` for the components listed in §5. Use Tailwind utilities with the token names for layout. Never write raw hex in app code. The only exception is form theme data (§8).

## 2. Colour

Tokens (each one has a light and a dark value in `tokens.css`):

| Token | Use |
| --- | --- |
| `canvas` | Page background |
| `surface` | Cards, panels, inputs, form card |
| `surface-raised` | Menus, popovers, toasts, the dragged question |
| `surface-sunken` | Wells: builder preview area, ad slot, skeletons, progress track |
| `ink` | Text **and the primary button fill** |
| `ink-muted` | Secondary text |
| `ink-inverse` | Text on ink |
| `line` | Dividers, card borders (decorative only) |
| `line-strong` | Input, checkbox and radio borders (3:1+) |
| `focus` | 2px focus outline, 2px offset, on every focusable element |
| `danger`, `danger-tint`, `danger-deep`, `on-danger` | Errors and delete only |
| `overlay` | Dialog scrim |

Six brand colours, each with `<c>`, `<c>-tint`, `<c>-deep` and `on-<c>`:

| Colour | Means |
| --- | --- |
| **blue** `#2E5BFF` | Text questions (short, long, email, number, phone, URL), links, default form accent, funnel "views" |
| **violet** `#7B4DFF` | Choice questions (multiple choice, checkboxes, dropdown, yes/no), logic jumps, funnel "starts" |
| **sun** `#FFC21A` | Rating and opinion scale, stars, warnings |
| **green** `#10B86A` | Date questions, success, Published, funnel "completions" |
| **coral** `#FF5B3A` | File upload, growth moments (Made with Formivo hover, sign-up band) |
| **pink** `#FF4D9E` | Statement, welcome and thank-you screens |

Rules:
- A question type keeps its colour everywhere: chip, number badge, outline row, summary chart and card stack.
- Text on a solid fill uses `on-<c>`: white on blue and violet, ink on the others, and ink on every fill in dark mode.
- Coloured text on surface: only `blue` or `violet`. For the others, use `<c>-deep`. Sun and green icons on white also need `-deep`.
- Chips, stat cards and selected options: `<c>-tint` background with `<c>-deep` text.
- Coral is never an error. Errors are `danger`.
- All pairs are checked: body text 4.5:1 or better in both themes, borders and icons 3:1 or better.

## 3. Type

| Class / Tailwind | Size / line, weight | Use |
| --- | --- | --- |
| `display-xl` | 76/0.95, 800 (92px in the landing hero) | Landing hero only |
| `display-l` | 48/52, 750 | Landing section titles (36px on mobile) |
| `display-m` | 32/38, 700 | App page titles, big numbers |
| `title` | 22/28, 650 | Card, dialog and form titles |
| `heading` | 17/24, 600 | Panel headings |
| `body-l` | 17/26 | Landing and onboarding text |
| `body` | 15/22 | App default |
| `body-strong` | 15/22, 600 | Labels, row titles |
| `small` | 13/18, 500 | Meta, helper text, chips |
| `caption` | 12/16, 500 | Ad label, key hints, legal. Never smaller |
| `question` | 28/34, 600 (22 under 480px) | Public form question, in the form theme font |
| `answer` | 20/28, 500 | Public form answers |

Display face: `font-display`. Everything else: `font-sans`. Sentence case everywhere. No all-caps labels. Never style one word of a headline differently. Body lines stay under 75 characters.

## 4. Shape, space, elevation, motion

- **Radius:** `xs` 6 (checkbox, key hint), `input` 12 (inputs, options, rows, menus), `card` 20 (cards, panels, ad slot), `sheet` 28 (dialogs, cookie banner, bottom sheets, landing demo frame), `pill` (buttons, chips, badges, avatars, progress, field pills).
- **Spacing:** 4px base (Tailwind's default scale): 4, 8, 12, 16, 20, 24, 32, 48, 64, 96. Card padding 24. App sections 32 apart. Landing sections 96 apart (64 on mobile).
- **Elevation:** cards are flat, with a 1px `line` border and **no shadow**. `shadow-float` is only for menus, popovers, toasts, the cookie banner, dialogs and the dragged question.
- **Widths:** app content max 1280px; the builder is full width; public form max 560px (one at a time) or 640px (classic); legal pages max 680px.
- **Touch targets:** 44px minimum. `fv-btn--sm` (36px) is for desktop toolbars only.
- **Motion:** 160ms for hovers and toggles, 240ms for panels and question changes, easing `--ease-out`.
  - One-at-a-time question change: out = up 16px + fade, in = from 16px below.
  - Drag: the lifted row tilts 1° and gets `shadow-float`.
  - **The only decorative animation:** on Publish, the success dialog's field stack drops in pill by pill (60ms stagger).
  - `prefers-reduced-motion`: crossfades only.

## 5. Components (`components.css`, prefix `fv-`)

| Class | Component | Notes |
| --- | --- | --- |
| `fv-root` | App root | Font, colour, background, focus ring |
| `fv-btn` + `--primary` / `--accent` / `--secondary` / `--ghost` / `--danger` / `--sm` / `--icon` / `--loading` | Button | Primary = ink, one per view. Accent (blue) = Publish, and OK/Submit on public forms (themed). Danger only inside a confirm dialog. Labels are verbs: "Copy link", never "Submit". |
| `fv-chip fv-chip--<colour>` | Question type chip | Icon + type name |
| `fv-chip fv-chip--filter` + `aria-pressed` | Filter chip | Dashboard and responses filters, Summary/Table switch |
| `fv-badge--published` / `--draft` / `--closed` | Status badge | |
| `fv-avatar` (`--sm`) | Avatar | Initials on a brand colour, chosen from the user id |
| `fv-field`, `fv-label`, `fv-req`, `fv-input`, `fv-textarea`, `fv-select`, `fv-help`, `fv-error` | Form field | Error: `aria-invalid` + `aria-describedby`. Say what to do. |
| `fv-search` | Search input | Pill, with a Lucide search icon |
| `fv-switch` | Toggle | Settings that apply at once |
| `fv-option`, `fv-key`, `fv-check` | Choice option | `role="radio"` or `"checkbox"` + `aria-checked`. Themed via `--opt`, `--opt-tint` and `--opt-ink` on a parent |
| `fv-rating`, `fv-star` | Star rating | Sun fill, sun-deep outline |
| `fv-scale`, `fv-scale-labels` | Opinion scale 0–10 | Wraps to 6 + 5 under 480px |
| `fv-progress > span` | Progress bar | Accent colour |
| `fv-card` | Card | |
| `fv-formcard`, `__stack`, `__title`, `__meta`, `__count` | Dashboard form card | Stack = one pill per question (max 4) in its type colour, on the tint of the first |
| `fv-qrow`, `__handle`, `__num`, `__title`, `__sub`, `__logic`, `fv-num--<colour>`, `--dragging` | Builder outline row | dnd-kit; keyboard reorder; title clamps to 2 lines |
| `fv-stat`, `--blue` / `--violet` / `--green` / `--sun` | Stat card | Funnel: blue views → violet starts → green completions |
| `fv-bar`, `__track`, `__fill`, `__pct` | Choice summary bar | Fill = the question type colour |
| `fv-ad`, `__label`, `__unit`, `--empty` | Ad slot | See §9 |
| `fv-madewith` (`--compact`) | Made with Formivo link | `--compact` under 420px |
| `fv-cookie`, `__actions` | Cookie banner | See §10 |
| `fv-preset`, `__face`, `__q`, `__btn` | Theme preset swatch | See §8 |
| `fv-empty` | Empty state | |
| `fv-skel` | Skeleton loader | |
| `fv-toast`, `__dot`, `--error` | Toast | Bottom centre, 4s; errors stay; Undo for 6s on delete |
| `fv-save`, `--saving`, `--error` | Autosave indicator | Next to the form title in the builder |
| `fv-stack`, `fv-c-<colour>`, `fv-t-<colour>` | Field stack pieces | Signature shapes |

Things to build with these classes + tokens (no new class needed): **dialog** (surface, `rounded-sheet`, `shadow-float`, `overlay` scrim, max 480px, title in `title`, actions right-aligned, Cancel ghost + main action); **dropdown menu** (surface-raised, `rounded-input`, `shadow-float`, 40px items, danger item last in `danger-deep`); **tabs** (pill tabs: active = `surface-sunken` background + ink text); **tooltip** (ink background, ink-inverse text, `caption`, `rounded-xs`); **table** (§7.6).

## 6. Iconography

Lucide only. Question types:

| Type | Icon |
| --- | --- |
| Short text | `Type` |
| Long text | `AlignLeft` |
| Email | `Mail` |
| Number | `Hash` |
| Phone | `Phone` |
| Website | `Link` |
| Multiple choice | `CircleDot` |
| Checkboxes | `SquareCheck` |
| Dropdown | `ChevronDown` |
| Yes/no | `ToggleLeft` |
| Rating | `Star` |
| Opinion scale | `Gauge` |
| Date | `Calendar` |
| File upload | `Upload` |
| Statement | `Quote` |

Other icons: Logic `Split`, drag `GripVertical`, duplicate `Copy`, delete `Trash2`, share `Share2`, QR `QrCode`, embed `Code`, export `Download`, views `Eye`, starts `Play`, completions `Check`.

## 7. Pages and layout (see `screens/`)

### 7.1 App shell
- Top bar: 64px, `surface`, bottom `line`.
- Logo lockup on the left, 28px high. Search in the centre (dashboard only). Avatar menu on the right: Account, Theme, Cookie settings, Log out.
- No sidebar.

### 7.2 Landing `/` (screen 01)
1. Header: logo, Templates, How it's free, Log in, **Sign up free**.
2. Hero, two columns:
   - Left: `display-xl` "Forms people finish.", `body-l`, **Sign up free** + **Try the demo**, and the small line "No card, no trial, no response limit."
   - Right: the **working demo form**, a real one-at-a-time form in a `rounded-sheet` frame on the field-tile pattern.
   - Stacks on mobile, with the text first.
3. Question types: all 15 chips in colour.
4. Comparison with "typical paid form builders": a table with the columns Feature, Typical paid form builders and Formivo. Formivo values are in `green-deep`. **Never name another product.**
5. Three steps: Build, Share, Read the answers. This is a real sequence, so number it 1–3 in blue, violet and green circles.
6. Templates: 6 cards with field stacks, in 3 columns:
   - Contact form
   - Event RSVP
   - Customer feedback
   - Job application
   - Quiz
   - Poll
7. "How Formivo stays free": the ripple pattern and a plain explanation of where ads show.
8. Ink CTA band on the field-tile-on-ink pattern, with a sun **Sign up free** button.
9. Footer: Privacy policy, Terms, Cookie settings.

No ads on the landing page. Patterns: one per section, never in two sections in a row.

### 7.3 Auth: `/signup`, `/login`, `/reset`, magic link
- Split layout ≥1024px: the form on the left (max 400px, centred), the onboarding-hero pattern on the right on `sun`. Under 1024px, the form only.
- Fields: email, password with a show toggle, and **Create account** / **Log in**.
- A text link "Email me a sign-in link instead" switches to the magic-link mode.
- After a magic link is sent: an empty state "Check your inbox", with the address in bold and a **Resend** ghost button (60s cooldown).
- Onboarding: one dialog after first sign-up, asking "What will you make first?". Six template cards plus "Start blank".

### 7.4 Dashboard `/forms` (screen 02)
- Title "Your forms" with a count line underneath, and **New form** on the right.
- Filter chips (All forms, Published, Drafts, Closed). Search lives in the top bar.
- Grid of `fv-formcard`, `minmax(240px,1fr)`, 20px gap.
- The ad sits in a 300px right column at ≥1280px. Below that, it gets a full row after the 6th card.
- Card menu: Open, Duplicate, Rename (inline in a dialog), Copy link, Delete (confirm dialog: "Delete Customer feedback and its 312 responses? This can't be undone.").
- New form dialog: Start blank, or the six templates.
- Empty state: the `empty-forms.svg` drawing, "Make your first form", **New form**.

### 7.5 Builder `/forms/:id/edit` (screen 03)
- Header:
  - Back, the editable form title with `fv-save` under it.
  - Pill tabs **Build**, **Share**, **Responses**.
  - **Preview** (secondary) and **Publish**, which reads **Publish changes** once the form is live and **Unpublish** in the menu (accent).
- Three columns:
  - Outline, 340px: welcome row, question rows and thank-you row, with **Add question** at the bottom. Its menu groups the types by colour: Text (blue), Choice (violet), Rating (sun), Date (green), File (coral), Statement (pink).
  - Live preview, centre, on `surface-sunken`, with a Desktop/Phone toggle. It renders the form theme.
  - Settings panel, 340px, with segmented tabs:
    - **Question:** type chip, title, description, placeholder, options with an Other switch, min/max, required, randomize.
    - **Logic:** rules shown as sentences, e.g. "If answer **is** [Other] → jump to [Q4]", with operator and target dropdowns. Violet-tint rule cards.
    - **Theme:** see §8.
    - **Settings:** display mode (One at a time / Classic), close on date, close after N responses, closed message, one response per browser, show progress bar, redirect URL after submit.
- Under 1024px: the preview goes full width; the outline and settings open as bottom sheets from a bottom bar.
- Publish success dialog: the field-stack animation, "Your form is live", the link with **Copy link**, and **Open Share**.

### 7.6 Share tab
- Three cards:
  - **Link:** a read-only input with **Copy link**.
  - **QR code:** a 200px preview on white, ink modules, the Formivo mark in the centre on an 18% white square, and **Download PNG**.
  - **Embed:** a code box on `surface-sunken` in a monospace font with **Copy code**, plus width/height inputs.
- A note under it: the Open Graph preview (title, description and the form's theme as the image ground).

### 7.7 Responses `/forms/:id/responses` (screen 07 shows dark mode)
- Pill switch Summary / Table, and **Export CSV**.
- **Summary:**
  - A funnel row of 3 `fv-stat` cards.
  - One card per question:
    - Choices: `fv-bar` in the type colour.
    - Ratings and scales: the average as a display number, plus a 0–10 sun column chart (Recharts: radius 8 at the top, no grid, no axis lines).
    - Text: the latest 3–20 answers, then "Show all N answers".
  - The ad sits in a 300px right column under the stats (after the 3rd card on mobile).
- **Table:**
  - Sticky header, sortable column headers (chevron icon), search, `small` text and 48px rows.
  - A checkbox column for selecting rows; **Delete 3 responses** appears in a bar.
  - Clicking a row opens a right side sheet (480px) with one response and Previous/Next.
  - Wide tables scroll inside the card.
- Empty: "No responses yet. Share your link to get the first one." with **Copy link**.

### 7.8 Public form `/f/:slug` (screens 04–06)
- Full screen in the form theme. No app chrome, no ads.
- **Welcome screen:** title in `display-m` in the theme font, description, **Start** (accent), and "Takes about 2 minutes" in `small`.
- **One at a time:** progress bar (when enabled), "3 of 5", question, description, answers, **OK** with the "press Enter" hint, and up/down buttons at the bottom right. The Made with Formivo link sits bottom-left.
- **Classic:** all questions in one column (640px), 48px apart, numbered, then one **Submit**.
- Validation messages appear under the field in `danger-deep`. On Submit, focus moves to the first error.
- **Thank-you screen:**
  - Ripple pattern header (or the creator's background image), the message, the optional redirect countdown ("Taking you back in 5…"), and Made with Formivo.
  - Then one ad (after consent).
  - The cookie banner appears here only.
- **Closed, not found, or limit reached:** a centred empty state in the theme, showing the creator's closed message when one is set.
- **Already answered** (one per browser): "You've already filled in this form. Thanks!"
- **Spam protection:**
  - A hidden honeypot field (visually hidden, `tabindex="-1"`, `autocomplete="off"`).
  - Time-to-submit and throttle errors show as a calm error: "That was quick! Please wait a moment and submit again."

### 7.9 Account, legal, 404
- **Account:** a `fv-card` stack, max 640px: email, password, theme (System/Light/Dark), and delete account (danger, with a confirm dialog).
- **Privacy and Terms:**
  - Reading layout, max 680px, `display-m` title, `body-l` text.
  - "Last updated" line in `small`.
  - Headings in `title`, links in `blue-deep`.
- **404:** field-tile pattern band, "This page doesn't exist", **Go to your forms**.

## 8. Form themes (creator customisation)

A form's `theme` JSON: `{ preset, mode, background, backgroundImage, overlay, text, muted, accent, onAccent, font }`. On the public form root, map it to CSS variables:

- `--canvas`: background
- `--ink`: text
- `--ink-muted`: muted
- `--blue`: accent
- `--on-blue`: onAccent
- `--opt`: accent
- `--opt-tint`: accent at 15% over the background (precomputed hex)
- `--opt-ink`: text
- `--surface`: background lightened 40% (light) or darkened 20% (dark)
- `--line-strong`: text at 55%

Use the font on the root.

| Preset | Mode | Background | Text | Muted | Accent | On accent | Font |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Formivo | light | #F3F4F7 | #17171C | #5B606D | #2E5BFF | #FFFFFF | Onest |
| Midnight | dark | #0F1014 | #F2F3F6 | #A3A8B5 | #A387FF | #17171C | Onest |
| Ocean | dark | #1A3AC2 | #FFFFFF | #E3EAFF | #FFC21A | #17171C | Space Grotesk |
| Sunbeam | light | #FFF4D1 | #2B2100 | #6E4E00 | #17171C | #FFFFFF | Bricolage Grotesque |
| Mint | light | #DDF6E9 | #0B3B27 | #2F5E49 | #086B45 | #FFFFFF | Nunito |
| Bubblegum | light | #FFE3F0 | #4A0F2C | #7D2F55 | #A8175A | #FFFFFF | Plus Jakarta Sans |
| Coral | light | #FF5B3A | #17171C | #3A1A10 | #17171C | #FFFFFF | Bricolage Grotesque |
| Lilac night | dark | #2A1F55 | #F4F0FF | #C9BEF0 | #FFC21A | #17171C | Plus Jakarta Sans |
| Paper | light | #FFFFFF | #1E1E22 | #5B606D | #17171C | #FFFFFF | Fraunces |

All 9 presets pass 4.5:1 for text and muted text, and 3:1 for the accent against the background.

**Font list:** Onest, Bricolage Grotesque, Space Grotesk, Nunito, Plus Jakarta Sans, Fraunces, Lora, IBM Plex Mono. Load only the chosen one, on the public form.

**Theme editor** (builder → Theme tab), top to bottom:
1. Preset grid (`fv-preset`, 2 columns in the 340px panel).
2. Background: swatch + hex input, or **Upload image** (Supabase storage, max 5 MB) with a "Darken image" slider from 0–70%.
3. Accent: the six brand colours + custom hex.
4. Font: a dropdown, each option shown in its own font.
5. Light / Dark switch.

Behaviour:
- Changing any value after picking a preset shows "Custom".
- If the accent is under 3:1 against the background, show a sun chip: "Hard to see. Try a darker accent."
- Text colour is picked automatically for contrast unless the creator sets it.

## 9. Ads (`<AdSlot id="..."/>`)
- Renders `fv-ad` with an "Advertisement" `caption` label and an AdSense unit inside `fv-ad__unit`.
- Without `VITE_ADSENSE_CLIENT`, or without ad consent, it renders **nothing** (no empty box).
- **Allowed places only:**
  - Dashboard: right column, or a row after the 6th card.
  - Response summary: right column, or after the 3rd card.
  - Thank-you screen: under the message, max 336px.
- One per view. Never in the builder, on landing, auth, legal or account pages, or anywhere on a public form before submit.

## 10. Growth, cookies, legal
- **Made with Formivo** (`fv-madewith`): on every public form (bottom-left) and thank-you screen (centred). It links to `/?ref=badge&form=<slug>`. Use `--compact` under 420px. On dark or saturated themes: a transparent background, a 35% white border and white text.
- **Cookie banner** (`fv-cookie`):
  - Bottom-right floating sheet (full width on mobile).
  - **Only necessary**, **Choose** and **Accept all** are the same size. Accept is primary, the others secondary.
  - "Choose" opens a dialog with Necessary (on, locked) and Advertising (off) switches.
  - AdSense script loads only after consent.
  - Choice stored in localStorage. "Cookie settings" in footers reopens it.
  - On `/f/:slug` the banner appears only on the thank-you screen.
- Legal pages: §7.9.

## 11. Voice and copy
- Plain, warm and short. Sentence case. No exclamation marks in the app, except the friendly spam-check message. No "Oops".
- Buttons are verbs, and the toast repeats the verb:
  - Publish → "Published"
  - Copy link → "Link copied"
  - Delete → "Form deleted" + Undo
- Errors say what to do next, e.g. "Add the part after the dot, like .nl".
- Empty states invite an action and offer one button.
- Say **free** plainly. Compare only with "typical paid form builders". Never name competitors.
- English UI. Dates as "3 Dec" and "Edited 2 hours ago". Numbers as 1,204.

## 12. States checklist (every page)
- Loading: `fv-skel` shaped like the content, and `fv-btn--loading` on buttons.
- Empty: a drawing or field stack, a title, one line and one action.
- Error: what happened and what to do; Retry where it helps; never a blank page.
- Feedback: a toast or an `fv-save` for every action.
- Accessibility: real buttons and links; labels on every input; the `focus` ring; `aria-live="polite"` on toasts and save state; keyboard reordering in the builder; the A/B/C and Enter shortcuts on public forms, announced in the question's description for screen readers.

## 13. Brand assets (`brand/`)

| File | Use |
| --- | --- |
| `formivo-lockup.svg` / `-dark.svg` | Header logo (28–32px high) |
| `formivo-mark.svg` / `-dark` / `-mono` | Small spaces; the mark inside Made with Formivo |
| `formivo-app-icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | PWA manifest and home screen |
| `favicon.svg`, `favicon-32.png` | Favicon |
| `og-image.png` | Default social sharing image (1200×630) |
| `formivo-stack-*.svg` | Alternative logo direction C, not used in the app until chosen |

Logo wordmarks are outlined paths. Clear space around the logo = the dot's height. Minimum sizes: mark 20px, lockup 96px wide.

## 14. Patterns (`assets/patterns/`)

| Pattern | Where |
| --- | --- |
| Field tile | Landing hero demo frame, 404 |
| Field tile on ink | Landing CTA band |
| Ripple | Landing "free" section, thank-you header, publish dialog |
| Crowd | Response milestones (100th response dialog) |
| Onboarding hero | Auth side panel, and the default social image |
| Border strip | Email headers |

Rules: one per screen, never behind running text, never in the builder or on a question screen.

## 15. Reference screens (`screens/`)

1. `01-landing.png`
2. `02-dashboard.png`
3. `03-builder.png`
4. `04-public-form-phone.png` (Sunbeam theme)
5. `05-thank-you-cookie-choice-phone.png`
6. `06-thank-you-with-ad-phone.png`
7. `07-responses-dark.png`

They are local renders of the designs on the Formivo screens canvas (https://claude.ai/artifact/MR9rKecb76f5XGmP6Sr8EU). Match their layout, spacing and hierarchy.
