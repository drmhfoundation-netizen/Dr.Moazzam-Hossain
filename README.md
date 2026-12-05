# Dr. Md. Moazzam Hossain — Official Website + CMS

React + Vite + TypeScript, Supabase (Postgres, Auth, Storage, RLS), GSAP, pdf.js. Deploys on Netlify.

> **Status: not yet built or run.** The files were written without network access, so `npm install`, `npm run build`
> and the SQL have never been executed. Expect a few small fixes on first run. Please report errors and they can be fixed one by one.

## Language rule
Personal names, institution names, category names and place names are stored and shown in **English by default**.
If an admin also fills the Bengali field, the Bengali version is shown on the Bengali site. Ordinary text stays Bengali.
If a Bengali field is empty, the English text is shown instead.

## Writing and publishing news
Log in at `/admin`, open **News**, press **+ New**. Write the Bengali and/or English headline, use the rich-text editor, add photos,
then set Status to *published* (immediately) or *scheduled* (with a date), or press **Publish** in the list. The byline defaults to the editor's name.
Give the editor the **Super Admin** or **Content Manager** role. The **Editor** role sees only News, Gallery and Media in the menu and cannot delete.

## 1. Supabase setup
1. Create a project at supabase.com.
2. SQL Editor: run `001_schema.sql`, `002_seed_and_pdf_policy.sql`, `003_english_default_names.sql`, `004_news_author.sql`, then `005_fix_name_spelling.sql` (in `supabase/migrations/`).
3. Authentication > Users > Add user (your email and password).
4. Make yourself Super Admin (SQL Editor):
   `insert into admin_users (user_id, role, display_name) values ('<YOUR-USER-UUID>', 'super_admin', 'Admin');`
5. Project Settings > API: copy the Project URL and the **anon** key. Never use the service_role key in this app.

## 2. Run locally
```
npm install
cp .env.example .env     # fill in the two values
npm run dev
```
Public site: http://localhost:5173 — Admin: http://localhost:5173/admin

## 3. Deploy on Netlify
Push to GitHub, import the repo in Netlify. Build command `npm run build`, publish directory `dist`
(already in `netlify.toml`, which also contains the SPA redirect). Add `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` under Site settings > Environment variables.

## 4. First content steps (all in /admin)
1. Hero / Profile: upload the transparent portrait, adjust position and size.
2. Website settings: logo, favicon, colors, contact JSON, social JSON.
3. Gallery photos, Books, Institutions, Foundations, News, and so on. Nothing is pre-filled except the facts you supplied.

## What works (by design)
- Every public section reads from the database. Public queries show only published (or due scheduled) content.
- Hero: career highlights left, portrait right, no card. Gallery immediately follows.
- Generic admin CRUD for every content type: search, status filter, pagination, drafts, scheduling, confirm-before-delete, toasts,
  required-field validation, drag-and-drop reorder (`sort_order`), visibility toggles, rich-text editor, image/PDF upload with type and size checks.
- Replacing or deleting a record removes its orphaned files from Storage. Cancelling a form removes files uploaded in that form.
- Roles: Super Admin (everything, users, audit log), Content Manager (edit + delete), Editor (create/edit, no delete). Enforced by RLS, not just the UI.
- Book detail page with built-in PDF reader (pages, zoom, full-screen, mobile width fit).

## Known limits (be aware)
- **PDF download setting is a UI control.** The PDF of a published book must be readable by the browser, so a determined visitor can still
  save it. If you need true protection, add an Edge Function that streams pages instead.
- Media library: upload, search, delete. Per-file "where is this used" tracking is not implemented.
- Dropdown menus: supported through `parent_id` in Navigation.
- Typography settings accept any Google Fonts family name; colors apply live.
- No sitemap.xml generator yet (robots.txt is included). Add a Netlify function or a build script later.
- Styling is hand-written CSS (not Tailwind), and animations use GSAP only (not Framer Motion).
- Social activities, awards and media entries have list pages but no individual detail pages yet.
- Admin panel is usable on mobile but optimized for desktop. Institution photo management is done in "Institution / foundation photos".
- Not tested: RLS policies against a live project, uploads, scheduled publishing, reorder, mobile layouts.
