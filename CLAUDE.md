# Formivo

Formivo is a free form and survey builder: unlimited forms and unlimited responses, paid for by ads. Creators build forms in a drag-and-drop builder, share a public link (`/f/:slug`), and read the answers as charts, a table or a CSV export.

## Stack
- Vite + React 18 + TypeScript + Tailwind CSS, React Router (BrowserRouter)
- Supabase (auth, Postgres, storage) through `@supabase/supabase-js`
- dnd-kit for drag and drop, Recharts for charts, lucide-react for icons
- Builds to static files in `/dist` for Hostinger shared hosting. GitHub Actions pushes `/dist` to the `deploy` branch.

## Design rules
- **Read `DESIGN.md` and look at every image in `screens/` before building or changing any UI.**
- Use only the tokens (`tokens.css`, `tailwind.preset.cjs`) and the `fv-*` classes in `components.css`. No raw hex colours, no new fonts, radii or shadows.
- Brand files live in `public/brand/`, patterns in `src/assets/patterns/`.
- Ads appear only where DESIGN.md §9 allows. Never on a form while someone is filling it in.
- Never name competitors. Say "typical paid form builders".
- If DESIGN.md doesn't cover something, use a neutral default from the existing tokens and add it to a "Design gaps" list for the owner.

## Working with the owner
- The owner has no coding experience. Explain every step in plain language, without jargon, and say what they need to do and where to click.
- Ask before installing anything new, creating accounts or services, or running anything that changes their Supabase project or GitHub repository.
- The owner is in the Netherlands, so EU/GDPR rules apply (cookie consent before ads).
