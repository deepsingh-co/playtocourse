# Play To Course — Creator Blogs & Dynamic Skills Hub

Neo-brutalist pop-color hub that turns real Instagram & YouTube creator videos into **SEO-friendly blog guides** with prompts, PDFs, links, images and downloadable `.md` skills attached. Visitors never log in; every resource click is counted; there is a contact inbox, a YouTube/Instagram **video + thumbnail downloader**, and everything is managed from a secret, server-protected admin console.

- **Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS, Lucide React, Supabase (Auth + Postgres + Storage + RLS)
- **Domain:** `https://playtocourse.app`
- **Preview mode:** works with zero env vars using a clean file-backed mock DB (no demo channels, videos or resources — only real content you add is shown)

---

## 1. Quick start (local preview, no Supabase needed)

```bash
npm install
npm run dev
```

Open http://localhost:3000.

- Public site: `/` (channels + latest guides), `/blog`, `/tools/video-downloader`, `/contact`
- Admin console (preview mode): `/studio-ptc-9x4k/login`

Preview-mode admin credentials (only on a local machine, when `NEXT_PUBLIC_SUPABASE_*` are blank):

| Field    | Value                     |
| -------- | ------------------------- |
| Email    | `admin@playtocourse.app`  |
| Password | `PlayToCourse#2027`       |

You can override both with `ADMIN_EMAIL` and `ADMIN_MOCK_PASSWORD`. Preview-mode edits are stored in `.data/mock-db.json` and uploads in `.data/uploads/` (delete `.data/` to reset to an empty site).

> **Deployed builds are locked:** on Vercel (`VERCEL=1`) the preview admin and its demo-credentials hint are disabled automatically. Admin sign-in starts working as soon as `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `ADMIN_EMAIL` are set (Supabase mode). Only set `ADMIN_ALLOW_MOCK=1` if you deliberately want the file-backed preview admin on a private staging deployment — data in `/tmp` is ephemeral there.

> `/admin` and `/admin/*` always return a standard 404. The admin console is mounted only at `ADMIN_SECRET_PATH`.

---

## 2. Connect Supabase (one-time, ~5 minutes)

1. Create a project at https://supabase.com (region Mumbai `ap-south-1` recommended).
2. Open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - Creates `channels`, `videos` (with `blog_content` + `excerpt`), `resources`, `contact_messages`, `admin_users`, RLS policies, the `increment_resource_click` RPC and the public `ptc-resources` Storage bucket with admin-only write policies.
   - Safe to re-run. **Upgrading from the old "Play To Code" database?** Running the file renames `videos.blog_script` → `videos.blog_content`, adds `excerpt` and creates `contact_messages` automatically.
3. New query → paste [`supabase/seed.sql`](supabase/seed.sql) → **Run** (optional — it inserts nothing; it explains how to add real content from the admin console or with SQL).
4. **Authentication → Users → Add user**: enter your real admin email and a strong password. Confirm the user (auto-confirm).
   - Recommended: **Authentication → Providers → Email**: disable *Allow new users to sign up*.
5. **Allow-list the admin email in the database** (SQL Editor):

   ```sql
   insert into public.admin_users (email)
   values ('YOUR_ADMIN_EMAIL_HERE')
   on conflict (email) do nothing;
   ```

6. **Project Settings → API**: copy `Project URL` and `anon public` key into `.env.local`:

   ```env
   NEXT_PUBLIC_SITE_URL=https://playtocourse.app
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ADMIN_SECRET_PATH=/studio-<your-random-12-hex>
   ADMIN_EMAIL=YOUR_ADMIN_EMAIL_HERE
   ```

   Generate a fresh secret path (keep it private, never link it on public pages):

   ```bash
   node -e "console.log('/studio-' + require('crypto').randomBytes(6).toString('hex'))"
   ```

7. Restart `npm run dev`. Log in at `http://localhost:3000<ADMIN_SECRET_PATH>/login` with the Supabase user you created in step 4.
8. Add your **real** creators: **Manage Channels → + Add New Channel** (real handle + live profile URL), then **+ New Post** → paste the real YouTube / Instagram video link → write the blog post → attach resources → **Publish Live**. No fake channels or videos ship with the site.

**How admin security works**

- The login server action verifies `signInWithPassword`, then requires `user.email === ADMIN_EMAIL` **and** a matching row in `public.admin_users`.
- RLS only allows writes when `public.is_admin()` is true (`auth.jwt() ->> 'email'` exists in `admin_users`). Visitors (`anon`) can only `SELECT` channels, published videos and resources of published videos, call `increment_resource_click(uuid)`, `INSERT` a contact message (forced unread), and read the `ptc-resources` bucket.
- Every admin page, server action and upload API re-checks the admin identity on the server. Middleware additionally 404s `/admin*` and `/studio-admin*` (internal mount) and redirects unauthenticated visitors away from the secret path.

---

## 3. Deploy to Vercel (`playtocourse.app`)

1. Push this repo to GitHub (`origin main`).
2. In Vercel → project → **Settings → Environment Variables**, add for **Production** (and Preview if you like):

   | Key | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | `https://playtocourse.app` |
   | `NEXT_PUBLIC_SUPABASE_URL` | your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your Supabase anon key |
   | `ADMIN_SECRET_PATH` | `/studio-<your-random-12-hex>` |
   | `ADMIN_EMAIL` | your admin email |
   | `DOWNLOADER_SECRET` | long random string (signs download links) |
   | `YTDLP_COOKIES_FILE` | optional — server path to a cookies file for Instagram (not possible on stock Vercel functions; see section 5) |

3. Deploy: `npx vercel --prod` (or connect GitHub for auto-deploy; the old Turso env vars `TURSO_*`, `DATABASE_*`, `APP_SECRET`, `APP_URL` are no longer used and can be removed).
4. Verify after deploy:
   - `/` and `/?tab=youtube` show your real channels; `/blog` lists your published guides.
   - `https://playtocourse.app/admin` returns **404**.
   - `https://playtocourse.app<ADMIN_SECRET_PATH>/login` loads the admin login.
   - Sign in, publish a real post, confirm it appears on `/blog/<slug>` (old `/video/<slug>` links 308-redirect to `/blog/<slug>`).
   - Submit a test message on `/contact` and confirm it appears in **Messages**.
   - Paste a public YouTube link on `/tools/video-downloader` and confirm the 360p MP4 + thumbnail download.
   - In Supabase, check `resources.click_count` increments after clicking a public resource button.
5. Submit `https://playtocourse.app/sitemap.xml` and request indexing in Google Search Console (resubmit if the domain property already exists).

---

## 4. What's inside

### Public pages

| Route | Purpose |
| --- | --- |
| `/` | Hero, latest guides, Instagram / YouTube channel tabs, live search, downloader promo |
| `/blog` | SEO blog index with search + filter, `Blog` / `ItemList` / `BreadcrumbList` JSON-LD |
| `/blog/[slug]` | Full blog post: video embed, `BlogPosting` + `BreadcrumbList` (+ `FAQPage` when the post has an FAQ) JSON-LD, table of contents, Markdown article, sticky resource sidebar, share buttons, related guides |
| `/channel/[slug]` | Creator hero + blog guide cards with only attached resource-type badges |
| `/tools/video-downloader` | YouTube + Instagram video downloader with thumbnail download (HD/SD/HQ) |
| `/contact` | Contact form (saves to the admin Messages inbox; honeypot + rate limit) |
| `/video/[slug]` | Permanent 308 redirect → `/blog/[slug]` |

Resource actions: **link** → cyan `GET LINK`, **pdf** → coral `GET PDF`, **image** → lavender `GET IMAGE` + preview modal/download, **prompt** → yellow `COPY PROMPT` + viewer modal, **skill** → lime `GET SKILL (.MD)` download + copy. Every action calls `increment_resource_click`.

### Admin console (`${ADMIN_SECRET_PATH}/…`)

| Route | Purpose |
| --- | --- |
| `/login` | Lock screen, email + password, lime `Unlock Admin` |
| `/dashboard` | KPI cards (Channels, Published Posts, Resource Clicks, Active Skills, Unread Messages) + posts table (Edit / Live View / Delete confirm) |
| `/new-post` | Platform → channel filter, video URL with instant parser + `Auto-embed ready` + live mini preview, title, SEO excerpt (max 300), optional thumbnail URL, Markdown blog editor (H2/H3/Bold/Link/Code/List/Quote + preview), SEO tips, 5-type resource uploader with progress, reorder/remove, `Publish Live` |
| `/edit/[id]` | Same editor pre-filled for an existing post |
| `/channels` | Tabs All / Insta / YouTube, editable channel cards (name, handle, bio, profile URL, avatar upload, accent color, badge, Step 1/Step 2 labels), `+ Add New Channel` |
| `/messages` | Contact form inbox: All / Unread filters, mark read/unread, mark all read, reply by email, delete confirm |

### Key files

- `src/app/page.tsx`, `src/app/blog/page.tsx`, `src/app/blog/[slug]/page.tsx`, `src/app/channel/[slug]/page.tsx`, `src/app/tools/video-downloader/page.tsx`, `src/app/contact/page.tsx` — public pages
- `src/components/HomeExplorer.tsx`, `BlogExplorer.tsx`, `BlogCard.tsx`, `MarkdownLite.tsx`, `ResourceHub.tsx`, `VideoDownloader.tsx`, `ContactForm.tsx`, `SiteHeader.tsx` — public UI
- `src/app/studio-admin/` — admin pages, server actions (`actions.ts`)
- `src/app/api/admin/upload/route.ts` — authenticated upload API (Supabase Storage or local preview)
- `src/lib/blog.ts` — Markdown helpers (headings/TOC, excerpt, stats, FAQ extraction, meta description)
- `src/lib/seo.ts` — JSON-LD builders (WebSite, Organization, BlogPosting, VideoObject, FAQPage, Breadcrumbs)
- `src/lib/data.ts` — data layer (Supabase or mock fallback); `src/lib/admin-auth.ts` — server admin verification
- `src/middleware.ts` — `/admin*` 404, secret path rewrites and auth redirects
- `src/lib/downloader/` + `src/app/api/tools/*` — downloader engine (InnerTube YouTube resolver, yt-dlp Instagram resolver, HMAC-signed file/merge routes)
- `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/not-found.tsx`, `next.config.ts` — SEO + redirects
- `supabase/schema.sql`, `supabase/seed.sql` — database, RLS, RPC, bucket + empty seed template

---

## 5. Video downloader (how it works + limits)

`POST /api/tools/resolve` parses the pasted link with the shared `parseVideoUrl()` allow-list (YouTube / Instagram only), then returns video metadata, thumbnail sizes and downloadable formats with **HMAC-signed same-origin URLs** (30-minute expiry).

- **YouTube (pure JS, InnerTube `ANDROID_VR` client):** works on any Node server, including stock Vercel functions. Always offers the ready-made muxed **360p MP4**. When `ffmpeg` is available, 720p / 1080p H.264 + AAC streams are listed too and merged on the fly by `GET /api/tools/merge` (fragmented MP4 streamed straight to the browser, nothing stored). Thumbnails: HD 1280×720 (when present), SD 640×480, HQ 480×360, MQ 320×180.
- **Instagram:** Instagram blocks anonymous scraping from data-center IPs, so reels/posts are resolved with **yt-dlp** (`YTDLP_PATH`, `yt-dlp` on PATH, or `python -m yt_dlp`) and usually need a cookies file (`YTDLP_COOKIES_FILE`). Without them the tool returns a clear, honest error — it never claims to work when it cannot.
- **Media proxy security:** `/api/tools/file` only fetches signed URLs whose host is on a strict CDN allow-list (`googlevideo.com`, `ytimg.com`, `cdninstagram.com`, `fbcdn.net`, …), HTTPS only, redirects re-validated hop by hop, no raw IPs. It is not an open proxy/SSRF vector. Rate limits apply to resolve/file/merge.
- **Environment:** `DOWNLOADER_SECRET` (required in production — otherwise a deterministic fallback derived from `ADMIN_SECRET_PATH` is used), optional `FFMPEG_PATH`, `YTDLP_PATH`, `YTDLP_COOKIES_FILE`.
- **Serverless reality check:** stock Vercel functions have no `ffmpeg` / `yt-dlp` binaries and short execution limits, so there YouTube 360p + thumbnails work everywhere, while HD merging and Instagram need a VPS / Docker / local Node host with those tools installed (set the env vars there). Also, only download content you own or have permission to use — the page shows a clear copyright/ToS notice.

---

## 6. Scripts

```bash
npm run dev        # local dev server
npm run build      # production build (type-check + lint clean)
npm run start      # serve production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
```
