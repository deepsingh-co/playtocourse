# Play To Course — Creator Scripts & Dynamic Skills Hub

Neo-brutalist pop-color hub that turns Instagram & YouTube creator videos into **scripts, prompts, PDFs, links, images and downloadable `.md` skills**. Visitors never log in; every resource click is counted; everything is managed from a secret, server-protected admin console.

- **Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS, Lucide React, Supabase (Auth + Postgres + Storage + RLS)
- **Domain:** `https://playtocourse.app`
- **Preview mode:** works with zero env vars using built-in mock data (8 channels, 16 videos, 40 resources)

---

## 1. Quick start (local preview, no Supabase needed)

```bash
npm install
npm run dev
```

Open http://localhost:3000.

- Public site: `/` (Instagram tab) and `/?tab=youtube`
- Admin console (preview mode): `/studio-ptc-9x4k/login`

Preview-mode admin credentials (only on a local machine, when `NEXT_PUBLIC_SUPABASE_*` are blank):

| Field    | Value                 |
| -------- | --------------------- |
| Email    | `admin@playtocourse.studio` |
| Password | `PlayToCourse#2027`     |

You can override both with `ADMIN_EMAIL` and `ADMIN_MOCK_PASSWORD`. Preview-mode edits are stored in `.data/mock-db.json` and uploads in `.data/uploads/` (delete `.data/` to reset to seed data).

> **Deployed builds are locked:** on Vercel (`VERCEL=1`) the preview admin and its demo-credentials hint are disabled automatically, and the public site serves the built-in seed content. Admin sign-in starts working as soon as `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `ADMIN_EMAIL` are set (Supabase mode). Only set `ADMIN_ALLOW_MOCK=1` if you deliberately want the file-backed preview admin on a private staging deployment — data in `/tmp` is ephemeral there.

> `/admin` and `/admin/*` always return a standard 404. The admin console is mounted only at `ADMIN_SECRET_PATH`.

---

## 2. Connect Supabase (one-time, ~5 minutes)

1. Create a project at https://supabase.com (region Mumbai `ap-south-1` recommended).
2. Open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - Creates `channels`, `videos`, `resources`, `admin_users`, RLS policies, the `increment_resource_click` RPC and the public `ptc-resources` Storage bucket with admin-only write policies.
3. New query → paste [`supabase/seed.sql`](supabase/seed.sql) → **Run**.
   - Seeds the 8 channels (4 Insta + 4 YouTube) and 16 demo posts. Replace the placeholder Instagram demo links with real ones from the admin panel.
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

**How admin security works**

- The login server action verifies `signInWithPassword`, then requires `user.email === ADMIN_EMAIL` **and** a matching row in `public.admin_users`.
- RLS only allows writes when `public.is_admin()` is true (`auth.jwt() ->> 'email'` exists in `admin_users`). Visitors (`anon`) can only `SELECT` channels, published videos and resources of published videos, call `increment_resource_click(uuid)`, and read the `ptc-resources` bucket.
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

3. Deploy: `npx vercel --prod` (or connect GitHub for auto-deploy; the old Turso env vars `TURSO_*`, `DATABASE_*`, `APP_SECRET`, `APP_URL` are no longer used and can be removed).
4. Verify after deploy:
   - `https://playtocourse.app/` and `/?tab=youtube` show 8 channels.
   - `https://playtocourse.app/admin` returns **404**.
   - `https://playtocourse.app<ADMIN_SECRET_PATH>/login` loads the admin login; wrong domain `/admin` never works.
   - Sign in, publish a test post, confirm it appears on `/video/<slug>`.
   - In Supabase, check `resources.click_count` increments after clicking a public resource button.
5. Submit the new `https://playtocourse.app/sitemap.xml` and request indexing for key URLs in Google Search Console.

---

## 4. What's inside

### Public pages

| Route | Purpose |
| --- | --- |
| `/` | Instagram channels (4) with pill toggle to YouTube, live search, 2×2 cards |
| `/?tab=youtube` | YouTube channels (4) |
| `/channel/[slug]` | Creator hero banner + video cards with only attached resource-type badges |
| `/video/[slug]` | Auto embed (YouTube `youtube-nocookie` / Instagram `/embed` + open-on-Instagram fallback), yellow script card with copy + toast, dynamic resource hub with modals |

Resource actions: **link** → cyan `GET LINK`, **pdf** → coral `GET PDF`, **image** → lavender `GET IMAGE` + preview modal/download, **prompt** → yellow `COPY PROMPT` + viewer modal, **skill** → lime `GET SKILL (.MD)` download + copy. Every action calls `increment_resource_click`.

### Admin console (`${ADMIN_SECRET_PATH}/…`)

| Route | Purpose |
| --- | --- |
| `/login` | Lock screen, email + password, lime `UNLOCK ADMIN ->` |
| `/dashboard` | KPI cards (Channels, Published Posts, Total Resource Clicks, Active Skills) + posts table (Edit / Live View / Delete confirm) |
| `/new-post` | Platform → channel filter, video URL with instant parser + `AUTO-EMBED READY ✓` + live mini preview, title, Markdown script editor with preview, 5-button resource uploader with progress, reorder/remove, `PUBLISH LIVE ->` |
| `/edit/[id]` | Same editor pre-filled for an existing post |
| `/channels` | Tabs All / Insta / YouTube, editable channel cards (name, handle, bio, profile URL, avatar upload, accent color, badge, Step 1/Step 2 labels), `+ ADD NEW CHANNEL` |

### Key files

- `src/app/page.tsx`, `src/app/channel/[slug]/page.tsx`, `src/app/video/[slug]/page.tsx` — public pages
- `src/components/VideoEmbed.tsx`, `src/components/ResourceHub.tsx`, `src/components/ScriptCard.tsx`, `src/components/HomeExplorer.tsx` — public UI
- `src/app/studio-admin/` — admin pages, server actions (`actions.ts`)
- `src/app/api/admin/upload/route.ts` — authenticated upload API (Supabase Storage or local preview)
- `src/lib/embedParser.ts` — YouTube/Instagram URL parser (shared by editor preview and player)
- `src/lib/data.ts` — data layer (Supabase or mock fallback), `src/lib/admin-auth.ts` — server admin verification
- `src/middleware.ts` — `/admin*` 404, secret path rewrites and auth redirects
- `supabase/schema.sql`, `supabase/seed.sql` — database, RLS, RPC, bucket + seed data

### Scripts

```bash
npm run dev        # local dev server
npm run build      # production build (type-check + lint clean)
npm run start      # serve production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
```
