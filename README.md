# PlayToCourse

**Turn any YouTube video into a course you'll actually finish.**

PlayToCourse is a full-stack learning app. Paste a public YouTube link and it becomes a structured
course: focused video lessons, plain-English study notes, recall quizzes graded on the server,
timestamped personal notes, an optional placement check, and a daily plan built around the time you
actually have. Finish a course and you earn a **trophy, three stars and a happy completion note** that
stay on your trophy shelf. It ships with a curated public library of seven courses so the catalog is
useful from day one, and learners can import their own private courses from any public YouTube video.

> **Status:** fully built, tested and verified against a production build (`next start`).
> **Live deployment is pending owner credentials** (Vercel + Turso; optional AI key). Follow
> [Deploy to production](#deploy-to-production) — it takes about 15 minutes.

---

## Features

**For learners**

- **Import any YouTube video** — paste a link on `/new`; PlayToCourse fetches the video's public
  metadata, splits it into a course and takes you straight to the learning room.
- **Two import modes** — *AI mode* (when an AI key is configured) writes lesson notes, quizzes and
  a placement check from the video's captions; *guide mode* works with zero paid keys and builds
  lessons from the creator's chapters (or even time slices), with no invented quizzes. Both modes are
  labelled honestly in the UI.
- **Reuse, don't duplicate** — importing a video that already has a course you can access opens that
  course instead of creating a copy.
- **Learning room** (`/learn/[slug]`) — privacy-enhanced YouTube player (`youtube-nocookie.com`)
  pinned to each lesson's exact time range, study notes tab, timestamped "My notes" tab, server-graded
  quiz with explanations and a "Replay the moment · m:ss" link, and complete/undo progress.
- **Placement check** (`/learn/[slug]/placement`) — answer a few questions to skip lessons you
  already know. Skipped lessons stay available to watch; completed lessons always count as complete.
- **Today plan** (`/dashboard`) — a day-by-day plan calculated from your remaining lessons and your
  chosen daily pace (30 / 60 / 90 / 120 minutes). Changing your pace never resets progress.
- **Achievements** — finish every active lesson in a course (completed or skipped by placement) and
  you unlock a trophy, three stars and a happy note written for that course. A celebration pops the
  moment you finish the last lesson; the trophy then lives in the course outline, on the dashboard
  **Trophy shelf** and on `/achievements`. Trophies are awarded once and never revoked if you undo a
  lesson later. Placing out of a course without completing any lesson does not award one.
- **Notes browser** (`/notes`) — every note across all courses, searchable and filterable by course.
- **Curated library** (`/courses`) — seven complete public courses with hand-written notes, quizzes
  and placement checks (e.g. *Python for Beginners*, *Git & GitHub*, *SQL & Databases*, *React*).
- **Study guides** (`/guides`) — three practical, keyword-targeted articles on turning YouTube videos
  into courses, active recall and building a self-paced learning plan, each with FAQs and internal
  links into the library.
- **Interactive 3D hero** — the landing page opens with a real-time Three.js "lesson deck": an olive
  play tile with a cream play glyph and progress bar, fanned lesson cards, an orbiting ring, a floating
  star and a ceramic pedestal that gently float and respond to drag, touch and the arrow keys. It
  follows the light/dark theme, pauses when scrolled off-screen or when reduced motion is requested,
  ships a static CSS fallback if WebGL is unavailable, and loads as its own client-only chunk so it
  never delays the first paint.
- **Fits your screen** — every page is usable without horizontal scrolling from 320 px phones to
  1920 px desktops. On desktop the hero is a two-column layout sized to the first viewport (the
  headline, primary action and 3D object all sit above the fold); on phones the headline, CTAs and
  trust bullets come first so the main action is always reachable, with the 3D object right below.
  The mobile navigation drawer scrolls on short screens, and auth pages wrap cleanly down to 320 px.
- **Thoughtful UX** — light/dark theme (cookie-persisted, no flash), keyboard and screen-reader
  friendly (skip link, landmarks, labelled controls, live regions, focus-trapped celebration dialog,
  reduced-motion support), self-hosted fonts and no third-party scripts or CDN assets.

**For the business / operator**

- Marketing site (landing, `/pricing`, `/about`, `/guides`), legal pages (`/privacy`, `/terms`),
  full SEO stack (per-page metadata, canonicals, Open Graph/Twitter cards, schema.org JSON-LD,
  dynamic sitemap, robots, web app manifest, generated Open Graph image at `/og.png`).
- Zero-config local setup with SQLite; production on libSQL/Turso; deploy anywhere Node.js 20+ runs.
- No fabricated testimonials or hard-coded stats: library numbers on the landing page come from the
  database.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript 5.9) |
| Styling | Tailwind CSS 4 with custom design tokens and themes in `src/app/globals.css` |
| Database | libSQL via Drizzle ORM — local SQLite file in development, Turso in production |
| Auth | First-party: bcrypt (cost 12) passwords, opaque 256-bit session tokens hashed in the database |
| Validation | Zod schemas in `src/lib/validation.ts` |
| AI (optional) | Any OpenAI-compatible chat completions API (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`) |
| 3D hero | Three.js r188 (direct, no wrapper library): procedural `ExtrudeGeometry` shapes, local `RoomEnvironment` reflections, theme-aware materials, client-only dynamic import |
| Tests | Vitest (unit) + Playwright (end-to-end script) |
| Fonts / icons | Fontsource (Instrument Sans, Bricolage Grotesque, Instrument Serif) and Lucide |

---

## Quick start (local)

**Requirements:** Node.js 20.9 or newer (tested on Node 22) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
#    Windows (PowerShell): Copy-Item .env.example .env.local
cp .env.example .env.local

# 3. Generate a secret for APP_SECRET and paste it into .env.local
#    openssl rand -base64 48

# 4. Create the SQLite database, apply migrations and seed the curated library
npm run db:setup

# 5. Start the dev server
npm run dev
```

Open <http://localhost:3000>.

**Demo account (local only):** set `SEED_DEMO_USER=true` in `.env.local` *before* running
`npm run db:setup` (it is already `true` in the local file created during development). Then sign in
with **demo@playtocourse.local** / **PlayToCourse#2026**. Never enable the demo user on a production
database.

**Production build locally:**

```bash
npm run build
npm start          # http://localhost:3000 (set PORT to change the port)
```

---

## Environment variables

Copy `.env.example` to `.env.local` for local work. Never commit real secrets — `.env*` files are
git-ignored except `.env.example`.

| Variable | Required | Description |
| --- | --- | --- |
| `APP_URL` | Yes in production | Public origin, no trailing slash (e.g. `https://playtocourse.com`). Used for canonical URLs, Open Graph metadata, `robots.txt` and `sitemap.xml`. |
| `APP_SECRET` | Yes in production | At least 32 characters. HMAC key that pseudonymises IPs and emails before they are stored in the rate-limit table. In production, rate-limited endpoints throw if it is missing or shorter than 32 characters. Generate with `openssl rand -base64 48` (PowerShell: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`). Rotating it simply resets rate-limit counters; it does not sign sessions. |
| `DATABASE_URL` | Yes | `file:./data/playtocourse.db` for local SQLite, or `libsql://<database>-<org>.turso.io` for Turso. |
| `DATABASE_AUTH_TOKEN` | With Turso | Database token from `turso db tokens create <database>`. Leave empty for local files. |
| `AI_API_KEY` | Optional | Enables AI course authoring. Any OpenAI-compatible provider works. `OPENAI_API_KEY` is accepted as an alias. Without a key, imports still work in guide mode. |
| `AI_BASE_URL` | Optional | Defaults to `https://api.openai.com/v1`. |
| `AI_MODEL` | Optional | Defaults to `gpt-4o-mini`. |
| `GOOGLE_SITE_VERIFICATION` | Optional | Meta-tag verification code from Google Search Console (rendered as `<meta name="google-site-verification">`). |
| `BING_SITE_VERIFICATION` | Optional | `msvalidate.01` code from Bing Webmaster Tools (rendered as `<meta name="msvalidate.01">`). |
| `SEED_DEMO_USER` | Local only | `true` makes `npm run db:seed` create the demo learner. Leave `false` or unset in production. |

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Production build. |
| `npm start` | Serve the production build (`PORT` defaults to 3000). |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules, React Hooks rules). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Vitest unit tests (8 files, 195 tests). |
| `npm run check` | `typecheck` + `test` + `build` — the full pre-deploy gate. |
| `npm run db:migrate` | Apply pending SQL migrations from `drizzle/` (tracked in `_migrations`). |
| `npm run db:seed` | Seed/refresh the seven curated courses (skips slugs that already exist) and optionally the demo learner. |
| `npm run db:seed -- --force` | Rebuild existing curated courses in place (deletes and recreates their lessons/quizzes; learner progress for those courses is removed with them). |
| `npm run db:setup` | `db:migrate` + `db:seed`. |
| `npm run test:e2e` | Playwright end-to-end suite against a running server (see [Testing](#testing--verification)). |

The database scripts load `.env.local` first, then `.env`; variables already set in your shell take
precedence.

---

## How it works

### Import pipeline (`POST /api/courses`)

1. Guard the request (same origin, JSON, session, CSRF), apply rate limits, validate the URL with Zod.
2. `parseYouTubeUrl` accepts only allow-listed YouTube hosts (`youtube.com`, `www.youtube.com`,
   `m.youtube.com`, `music.youtube.com`, `youtu.be`) and extracts an 11-character video ID. The ID —
   never the raw URL — is used to build embed, thumbnail and watch URLs.
3. If the learner can already access a course for that video (curated/public or one they own), it is
   returned with `existing: true`.
4. Otherwise the app fetches public metadata (`fetchYouTubeData`), then tries AI authoring when
   `AI_API_KEY` is configured. If AI is disabled, unavailable or the video has no usable captions,
   it falls back to `buildGuideCourse`.
5. The new course is saved as **private to its owner** (`is_public = 0`, `source = "ai" | "guide"`),
   with a unique slug. A failure part-way through deletes the partial course.

**Guide mode** builds modules from the video's chapters when there are at least three, otherwise it
splits the runtime into even time slices. It never fabricates quizzes or explanations.

### Study loop

- **Study notes** — written per lesson (AI or curated) with a summary, key points and key terms.
- **Recall quizzes** — `POST /api/quiz` grades on the server and returns the score, correct options,
  explanations and replay timestamps. Correct answers are never included in page HTML or course data
  sent to the browser before grading.
- **Placement** — `POST /api/placement` records lessons the learner already knows in
  `enrollments.skipped_lesson_ids` (only lessons from that course are accepted). Completed lessons
  are never marked as skipped; if both ever overlap, completion wins everywhere.
- **Plan** — `buildStudyPlan` in `src/lib/planner.ts` packs remaining lessons into days that fit the
  chosen pace; `courseProgressPercent` reports progress over active (not-skipped, or completed)
  lessons.
- **Persistence** — lessons completed, skipped lessons, last opened lesson, pace, notes and quiz
  attempts are stored per user in the database, so the plan follows you across devices.

### Achievements

- **Rule** (`hasEarnedAchievement` in `src/lib/achievement-rules.ts`) — a course is finished when at
  least one lesson is active (not skipped by placement) and every active lesson is completed.
  Completion always wins over a skip, and a learner who only skipped lessons has not finished
  anything, so no trophy is awarded.
- **Awarding** (`awardCourseAchievement` in `src/lib/achievements.ts`) — called after every
  `POST /api/progress` completion and after `POST /api/placement` when the learner already has
  completed lessons. It is idempotent (unique `(user_id, course_id)` index); only the request that
  actually inserts the row returns `newlyAwarded: true`, so the celebration fires exactly once.
  Undoing a lesson never removes an earned trophy. Courses finished before the feature shipped are
  backfilled silently on the next dashboard/achievements read.
- **Reward** — 3 stars, a deterministic happy note that names the course, and the completion date.
- **UI** — `AchievementCelebration` dialog (confetti, trophy medallion, animated stars, focus trap,
  Escape to close, scroll lock, reduced-motion aware) opens on the finishing request; the course
  outline shows a persistent **Trophy earned** banner that reopens it; the dashboard has a **Trophy
  shelf**; `/achievements` lists every trophy; the placement results page shows the trophy card when
  placement completes a course you had already started.

### Data model

`users`, `sessions`, `courses`, `modules`, `lessons`, `quiz_questions` (lesson quizzes and placement
questions share one table with a `kind`), `enrollments` (per learner/course: skipped lesson IDs, last
lesson), `lesson_progress`, `notes`, `quiz_attempts`, `achievements` (one row per finished
learner/course: stars, note, completion date), `rate_limits`, `_migrations`. Schema lives in
`src/lib/db/schema.ts`; migrations are plain SQL in `drizzle/` (`0001_init.sql`, `0002_achievements.sql`).

---

## Project structure

```
playtocourse/
├─ drizzle/                    # SQL migrations (0001_init.sql, …)
├─ scripts/
│  ├─ migrate.ts               # migration runner (npm run db:migrate)
│  ├─ seed.ts                  # curated catalog + optional demo user (npm run db:seed)
│  ├─ db-utils.ts              # loads .env.local then .env for scripts
│  └─ e2e.cjs                  # Playwright end-to-end suite (npm run test:e2e)
├─ src/
│  ├─ proxy.ts                 # per-request CSP nonce + security headers for pages
│  ├─ app/
│  │  ├─ layout.tsx            # fonts, theme cookie, global metadata + Organization/WebSite JSON-LD
│  │  ├─ page.tsx              # landing page (DB-driven library stats, WebApplication JSON-LD)
│  │  ├─ courses/              # public library + course detail (Course/Breadcrumb JSON-LD)
│  │  ├─ guides/               # SEO study-guide hub + 3 articles (Article/FAQ/Breadcrumb JSON-LD)
│  │  ├─ (auth)/login|signup   # auth pages (noindex)
│  │  ├─ (app)/dashboard|achievements|new|notes|settings
│  │  ├─ learn/[slug]/         # full-screen learning room + placement check
│  │  ├─ api/                  # auth, courses, notes, progress, quiz, placement, settings, health
│  │  ├─ og.png/route.tsx      # generated Open Graph image
│  │  ├─ robots.ts, sitemap.ts, manifest.ts, icon.svg
│  │  └─ pricing, about, privacy, terms, not-found, error
│  ├─ components/              # UI (landing + Three.js hero-scene, learn player, celebration, …)
│  ├─ content/guides.ts        # study-guide articles (sections, FAQs, related links)
│  ├─ data/seed-catalog.ts     # the seven curated courses
│  └─ lib/                     # db, auth (session, csrf, password, rate-limit), api guards,
│                              # validation, planner, achievements, seo, youtube, ai,
│                              # course-generator, queries, utils
├─ tests/                      # Vitest unit tests
├─ next.config.ts              # security headers, no-store on /api, asset tracing for /og.png
└─ .env.example
```

---

## Security model

**Authentication & sessions**

- Passwords are hashed with bcrypt at cost 12 (with a dummy-hash timing equaliser for unknown
  emails). Signup requires 10–72 bytes with at least one letter and one number.
- Sessions are opaque 256-bit random tokens. Only their SHA-256 hash is stored in `sessions`; the raw
  token lives in an `HttpOnly`, `SameSite=Lax` cookie that is `Secure` and `__Host-` prefixed in
  production (`__Host-playtocourse_session`; `playtocourse_session` on local `http://localhost`).
- Login failures always return the same message ("Email or password is incorrect.") and never set a
  cookie. Signing out deletes the session row and clears the cookie.
- Private pages (`/dashboard`, `/achievements`, `/new`, `/notes`, `/settings`, `/learn/*`) redirect
  guests to `/login?next=…`; `next` is restricted to same-site paths.

**Request hardening**

- Every mutating API route goes through `guardAuthenticatedMutation` (or `guardPublicMutation` for
  login/signup): `Origin` host must match the request host (`403 invalid_origin`), `Content-Type`
  must be `application/json` (`415 invalid_content_type`), session required (`401 unauthenticated`),
  and the `x-csrf-token` header must match the readable CSRF cookie in constant time (`403
  invalid_csrf`). JSON bodies are size-limited (`413 payload_too_large`) and malformed JSON is
  rejected (`400 invalid_json`).
- All browser mutations go through `apiRequest()` in `src/lib/client-api.ts`, which attaches the
  CSRF header automatically.

**Rate limiting** (atomic fixed-window counters in the database; identifiers are HMAC-SHA256 hashed
with `APP_SECRET`)

| Action | Limit |
| --- | --- |
| Login per email + IP | 10 per 15 minutes (plus 30 per IP per 15 minutes) |
| Signup | 5 per hour per IP |
| Course import | 15 per hour per IP and 25 per day per account |
| Notes | 120 per hour |
| Quiz / placement submissions | 240 per hour |
| Settings updates | 30 per hour |

Over-limit requests receive `429 rate_limited` with `retryAfterSeconds`.

**Input validation & data exposure**

- Every API body is parsed with a Zod schema (`src/lib/validation.ts`); unknown fields are stripped
  and limits are enforced (note ≤ 4,000 characters, ≤ 20 quiz answers, YouTube links ≤ 500
  characters, etc.).
- Quiz and placement question records never include `correctIndex` or `explanation` in data sent to
  the browser; grading happens server-side against the database rows.
- Access control lives in `src/lib/access.ts` and the query layer: private courses are only readable
  by their owner, and only lessons belonging to the target course are accepted for notes, progress,
  quiz and placement submissions.
- React escapes all rendered output; the `/courses` search reflects no raw HTML.

**Headers & CSP**

- `src/proxy.ts` issues a fresh nonce per page request and sets a strict production CSP:
  `script-src 'self' 'nonce-…' 'strict-dynamic' https://www.youtube.com https://s.ytimg.com` (no
  `unsafe-inline`, no `unsafe-eval`), `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`,
  `frame-ancestors 'none'`, `upgrade-insecure-requests`, and frames limited to
  `youtube-nocookie.com` / `youtube.com`.
- `next.config.ts` adds `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`,
  `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`, HSTS in production,
  `Cache-Control: no-store` on `/api/*`, and disables `X-Powered-By`.
- Video playback uses the YouTube IFrame API pointed at `https://www.youtube-nocookie.com`.
- The 3D hero loads Three.js from the app's own bundle and builds every mesh, material and
  reflection environment procedurally — no model files, textures, HDRIs or CDN requests — so the
  production CSP needs no extra allowances for it.

**Operations**

- `GET /api/health` checks the database with `SELECT 1` and returns `200` with `status: "ok"` or
  `503` with `status: "degraded"` — use it for uptime checks.
- Error responses are generic (`"Something went wrong on our side…"`); details are only written to
  server logs.

---

## Testing & verification

```bash
npm run lint        # 0 errors, 0 warnings
npm run typecheck   # clean
npm test            # 8 files, 195 tests
npm run check       # typecheck + tests + production build
```

Unit tests cover YouTube URL parsing and metadata handling, utilities (slugify, duration formatting,
safe redirects), the study planner and progress maths (including completed-vs-skipped overlap),
achievement rules (completion wins, all-skipped never awards, deterministic happy notes), AI
prompt/response parsing and guide-mode slicing, every Zod schema, the seed catalog's internal
consistency, and security primitives (bcrypt cost/verify/burn, constant-time compare, origin and
JSON content-type checks).

**End-to-end suite** — `scripts/e2e.cjs` (`npm run test:e2e`) drives a real browser against a running
production server and covers 43 checks: security headers and nonce CSP, origin/CSRF/JSON enforcement
on every API, login rate limiting, generic auth errors, guest redirects, XSS reflection, answer-key
leakage, `/og.png`, sitemap/robots/manifest, nonce-signed JSON-LD for landing/course/pricing/guides,
then browser flows for theme persistence, library search, category filters and real lesson/quiz
counts on every course card, course detail (with guide cross-links), signup,
learn player (YouTube privacy-enhanced embed, lesson switching, completion persistence, timestamped
notes, server-graded quiz with retry, `?t=` deep links), placement check, dashboard plan, the full
achievement flow (finishing the last lesson opens the celebration with trophy, 3 stars and a happy
note; Escape closes it; the trophy persists after reload and reopens from the outline; dashboard
trophy shelf and `/achievements`), placement-only progress awarding no trophy, `/new` reuse and a
live guide-mode import, notes browser, settings, sign-out, demo login, legal pages, the interactive
3D hero (canvas mounts, WebGL reports ready with its accessible label, and both the primary CTA and
the 3D object sit inside the first viewport on desktop 1440 × 900 and mobile 390 × 844), and mobile
layouts at 390 × 844 with no horizontal overflow.

```bash
# Fresh local DB seeded with the demo learner, then a production server:
#   SEED_DEMO_USER=true in .env.local, npm run db:setup
npm run build
npm start
# In another terminal:
npm run test:e2e
```

The suite needs a local browser: by default it launches system Chrome (`E2E_CHANNEL=chrome`);
`E2E_CHANNEL=msedge` uses Edge, or run `npx playwright install chromium` and set
`E2E_CHANNEL=chromium`. It creates an `e2e.*@example.com` user and a private course, and it
deliberately trips rate limits, so run it against a disposable local database and clear the
`rate_limits` table (or recreate `data/playtocourse.db`) before re-running within the same hour.
Screenshots and `results.json` are written to `EC_OUT` (default: `<tmp>/playtocourse-e2e`).

**Last verified locally:** production build on Next.js 16.5.3, 195/195 unit tests, 0 lint problems,
and **43/43 end-to-end steps passed** against `next start` on 2026-12-26. A viewport audit of the ten
public routes at nine sizes (320 × 568 up to 1920 × 1080) and the six signed-in routes
(`/dashboard`, `/new`, `/notes`, `/settings`, `/achievements`, `/learn/python-for-beginners`) at six
sizes found no horizontal overflow.

---

## SEO & growth

PlayToCourse is built to be found and shared. Everything below is already wired up; the only
post-launch work is submitting the live site to search engines and adding real social profiles.

**On-page foundation**

- **Central config** — `src/lib/seo.ts` holds the site name, description, URL helpers and every
  schema.org builder. `getSiteUrl()` reads `APP_URL`, so canonicals, Open Graph URLs, JSON-LD,
  `robots.txt` and `sitemap.xml` all switch to the production domain automatically.
- **Root metadata** (`src/app/layout.tsx`) — title template `%s · PlayToCourse`, description,
  keywords, `googleBot` directives (`max-image-preview:large`, `max-snippet:-1`), canonical base,
  Open Graph and Twitter cards using the generated `/og.png` (1200 × 630), and optional
  `google-site-verification` / `msvalidate.01` meta tags from env vars.
- **Per-page metadata** — every public page sets its own title, description, keywords, canonical URL
  and Open Graph/Twitter tags. Private app pages (`/dashboard`, `/achievements`, `/new`, `/notes`,
  `/settings`, `/learn/*`, `/login`, `/signup`) are `noindex` and disallowed in `robots.txt`.
- **Structured data** — rendered by `src/components/json-ld.tsx` with the per-request CSP nonce
  (never `unsafe-inline`):

  | Page | JSON-LD types |
  | --- | --- |
  | All pages (root layout) | `Organization`, `WebSite` (with `SearchAction`) |
  | Landing `/` | `WebApplication` (free offer, feature list) |
  | `/courses` | `CollectionPage` + `ItemList`, `BreadcrumbList` |
  | `/courses/[slug]` (public only) | `Course` (provider, free offer, `CourseInstance`, `teaches`), `BreadcrumbList` |
  | `/pricing` | `FAQPage`, `BreadcrumbList` |
  | `/guides` | `CollectionPage` + `ItemList`, `BreadcrumbList` |
  | `/guides/[slug]` | `Article`, `FAQPage`, `BreadcrumbList` |
  | `/about` | `AboutPage`, `BreadcrumbList` |
  | `/privacy`, `/terms` | `BreadcrumbList` |

- **Content hub** — `/guides` publishes three keyword-targeted study guides
  (`src/content/guides.ts`): *How to turn a YouTube video into a course you finish*, *Active recall
  for video learning* and *A self-paced learning plan that survives a busy week*. Each has a table of
  contents, key takeaways, an FAQ section (matching the `FAQPage` schema), related guides and CTAs
  into the library. Add new guides by appending to `GUIDES` — the hub, sitemap and static params pick
  them up automatically. Public course pages link back to the guides from their sidebar, and the
  header/footer/landing all link to `/guides`, so every public page is a couple of clicks from every
  other.
- **Crawl files** — `src/app/sitemap.ts` (dynamic: static pages, guides, public courses; private
  routes excluded) and `src/app/robots.ts` (disallows app/API routes, points to the sitemap and
  declares the host). `src/app/manifest.ts` provides the PWA manifest.
- **Shareable OG image** — `/og.png` is generated at build/runtime from `src/app/og.png/route.tsx`
  with the PlayToCourse mark, headline and domain.
- **Performance & accessibility** — self-hosted fonts, server components by default, no third-party
  scripts on marketing pages, semantic landmarks, skip link and reduced-motion support — all Core
  Web Vitals and accessibility signals Google rewards.

**Post-launch checklist (do these once the site is live)**

1. **Buy the domain and set `APP_URL`.** `playtocourse.com` (and `.app`, `.dev`, `.io`, `.in`, `.co`,
   `.live`, `.org`, `.net`, `.page`) were unregistered when this was written — purchase your
   favourite, add it in Vercel → Domains, set `APP_URL=https://your-domain` and redeploy. All
   canonical, Open Graph, JSON-LD, sitemap and robots URLs update automatically. The email
   `hello@playtocourse.com` in the footer/legal pages is a placeholder until the domain and mailbox
   exist.
2. **Google Search Console** — add the domain property, verify with DNS (recommended) or set
   `GOOGLE_SITE_VERIFICATION` to the HTML-tag value and redeploy. Submit
   `https://your-domain/sitemap.xml`. Use **URL Inspection → Request indexing** for `/`, `/courses`,
   `/guides` and each guide.
3. **Bing Webmaster Tools** — add the site, set `BING_SITE_VERIFICATION` (or import from Google
   Search Console) and submit the sitemap.
4. **Validate structured data** — run the homepage, a course page, `/pricing` and a guide through the
   [Schema Markup Validator](https://validator.schema.org/) and Google's
   [Rich Results Test](https://search.google.com/test/rich-results). All JSON-LD is nonce-signed, so
   view the rendered page source rather than raw HTML if you test with curl.
5. **Social profiles** — create real accounts and add their URLs to `sameAs` in
   `organizationJsonLd()` (`src/lib/seo.ts`), then share course and guide links (each has OG/Twitter
   cards).
6. **Content cadence** — publish one new guide or curated course per week, link every guide to at
   least two courses and every course page to a relevant guide. Target long-tail queries such as
   "learn python from youtube free", "how to actually finish a youtube course" and "active recall for
   video lectures".
7. **Measure** — check Search Console's Performance and Pages reports weekly (impressions, queries,
   indexed pages), fix any "Crawled – currently not indexed" pages by strengthening internal links,
   and watch Core Web Vitals in the field.
8. **Keep private pages out of the index** — confirm `/dashboard`, `/achievements`, `/learn/*` and
   `/api/*` stay `noindex`/disallowed; only public marketing, library and guide pages should rank.

---

## Deploy to production

PlayToCourse is a standard Next.js app and runs on any Node.js 20+ host. The recommended setup is
**Vercel** (hosting) + **Turso** (libSQL database), which is what this runbook covers.

> **Not yet deployed:** this repository was prepared without access to a Vercel account, GitHub
> remote or Turso database. Complete the steps below with your accounts to go live.

### Prerequisites

- A [Vercel](https://vercel.com) account (Hobby or Pro).
- A [Turso](https://turso.tech) account and the Turso CLI installed (`turso auth login`).
- This project in a Git repository on GitHub/GitLab/Bitbucket, or the Vercel CLI (`npx vercel`).
- A strong `APP_SECRET` and, optionally, an AI provider API key.

### 1. Create the production database

```bash
turso db create playtocourse
turso db show playtocourse --url          # → DATABASE_URL, libsql://playtocourse-<org>.turso.io
turso db tokens create playtocourse       # → DATABASE_AUTH_TOKEN (keep it secret)
```

### 2. Migrate and seed the production database

Run the migration and seed scripts from your machine against Turso. Variables set in your shell take
precedence over `.env.local`:

```powershell
# PowerShell
$env:DATABASE_URL = "libsql://playtocourse-<org>.turso.io"
$env:DATABASE_AUTH_TOKEN = "<token from step 1>"
npm run db:migrate
npm run db:seed
Remove-Item Env:DATABASE_URL, Env:DATABASE_AUTH_TOKEN
```

```bash
# macOS / Linux
DATABASE_URL="libsql://playtocourse-<org>.turso.io" DATABASE_AUTH_TOKEN="<token>" npm run db:migrate
DATABASE_URL="libsql://playtocourse-<org>.turso.io" DATABASE_AUTH_TOKEN="<token>" npm run db:seed
```

This creates the tables and the seven curated public courses. Make sure `SEED_DEMO_USER` is **not**
`true` in the environment used for seeding production. Migrations are never run automatically by
`next start`; re-run `npm run db:migrate` whenever new files are added to `drizzle/`.

### 3. Push the code

The project folder is not a Git repository yet:

```bash
git init
git add .
git commit -m "PlayToCourse"
git branch -M main
git remote add origin https://github.com/<you>/playtocourse.git
git push -u origin main
```

`.gitignore` already excludes `node_modules/`, `.next/`, `data/`, all `.env*` files except
`.env.example`, and test artifacts.

### 4. Import the project into Vercel

1. In Vercel: **Add New… → Project → Import** your repository.
2. Framework preset: **Next.js** (auto-detected). Build command `npm run build`, install command
   `npm ci`, Node.js 20 or newer. No `vercel.json` is needed.
3. Add these **Environment Variables** (Production, and Preview if you use it):

   | Name | Value |
   | --- | --- |
   | `APP_URL` | Your production origin, e.g. `https://playtocourse.vercel.app` (update after adding a custom domain) |
   | `APP_SECRET` | Output of `openssl rand -base64 48` (≥ 32 characters) |
   | `DATABASE_URL` | `libsql://playtocourse-<org>.turso.io` |
   | `DATABASE_AUTH_TOKEN` | Turso token from step 1 |
   | `AI_API_KEY` | *Optional* — leave unset to run in guide mode |
   | `AI_BASE_URL` | *Optional* — defaults to `https://api.openai.com/v1` |
   | `AI_MODEL` | *Optional* — defaults to `gpt-4o-mini` |
   | `GOOGLE_SITE_VERIFICATION` | *Optional* — Search Console HTML-tag verification code |
   | `BING_SITE_VERIFICATION` | *Optional* — Bing Webmaster Tools `msvalidate.01` code |

   Do **not** set `SEED_DEMO_USER` in production.

4. Click **Deploy**. Alternatively, from the project folder:
   `npx vercel` for a preview and `npx vercel --prod` for production (set the same variables with
   `npx vercel env add <NAME>` or in the dashboard).

### 5. Verify the deployment

- `GET https://<your-domain>/api/health` → `200` with `{"status":"ok","database":"up",…}`.
- `GET https://<your-domain>/` → response includes `Content-Security-Policy` with a nonce,
  `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and no
  `X-Powered-By` header.
- `/og.png` returns a PNG; `/robots.txt`, `/sitemap.xml` and `/manifest.webmanifest` return `200`
  and reference `APP_URL` (the sitemap lists `/guides`, each guide and every public course, and never
  lists `/dashboard` or `/achievements`).
- View the page source of `/` and `/courses/python-for-beginners`: JSON-LD scripts carry the
  response nonce and include `Organization`, `WebSite`, `WebApplication` / `Course` types.
- Sign up, import a video on `/new`, mark a lesson complete, add a note, take a quiz, reload and
  confirm everything persisted. Finish every lesson in a course and confirm the trophy celebration
  appears once, the trophy stays on the dashboard shelf and `/achievements`, and undoing a lesson
  does not remove it.
- Confirm cookies are set with `Secure; HttpOnly; SameSite=Lax` and names prefixed `__Host-`
  (HTTPS is required for `__Host-` cookies, which Vercel provides automatically).
- Then complete the [post-launch SEO checklist](#seo--growth) (Search Console, Bing, sitemap
  submission, structured-data validation).

### Custom domain, monitoring and backups

- Add your domain in Vercel → **Domains**, then update `APP_URL` to `https://your-domain` and
  redeploy so canonical links, Open Graph URLs, `robots.txt` and the sitemap use it.
- Point an uptime monitor at `/api/health` (expect `200`; `503` means the database is unreachable).
- Back up Turso periodically, e.g. `turso db dump playtocourse > backup-$(date +%F).sql`.
- **Other hosts:** any Node 20+ environment works with `npm ci && npm run build && npm start` and the
  same environment variables. Terminate TLS in front of the app (secure cookies require HTTPS).
  Rate limiting reads `x-real-ip` and the first `x-forwarded-for` entry, so configure your reverse
  proxy to overwrite/sanitise those headers rather than trusting client-supplied values — Vercel and
  most managed platforms already do this.

---

## Known limitations (beta scope)

- **No email flow yet** — there is no email verification, password reset, email change or self-serve
  account deletion. Add an email provider before opening signups to a large audience.
- **No billing** — PlayToCourse is presented as a free beta; there are no paid plans or payment
  integration.
- **AI mode needs a key and captions** — without `AI_API_KEY` every import runs in guide mode
  (chapters or even time slices, no generated notes or quizzes). AI mode also depends on the video
  exposing captions the provider can read.
- **Video hosting stays on YouTube** — nothing is re-uploaded; playback requires the viewer's network
  to reach YouTube. If the embed fails, the player shows an "Open on YouTube" fallback link.
- **Rate limits are fixed-window** counters in the database, not a distributed token bucket; this is
  appropriate for a single-region app on Turso and can be replaced with Upstash/Redis if needed.
- **Curated catalog** ships with seven courses in `src/data/seed-catalog.ts`. Adding a course means
  adding it to that file (or inserting via the database) and running `npm run db:seed`.
- **Static pages are dynamic** because the root layout reads the theme cookie and the library is
  database-driven; this is intentional so stats and catalog stay fresh.
- **Domain and email are placeholders** — `playtocourse.com` and `hello@playtocourse.com` appear in
  metadata, legal pages and the footer until the owner purchases the domain and mailbox. Set
  `APP_URL` to the real origin before launch; `organizationJsonLd().sameAs` is empty until real
  social profiles exist.
- **Achievements are local to the account** — there is no public profile or sharing card yet; the
  trophy shelf is private (`/achievements` is `noindex`).

---

## Credits

- Built as an original product — branding, copy, design system and code are PlayToCourse's own.
- Fonts: Instrument Sans, Bricolage Grotesque and Instrument Serif via Fontsource (SIL Open Font
  License). Icons: Lucide (ISC License).
- Curated courses link to and embed public YouTube videos; every video, thumbnail and channel name
  belongs to its creator and is credited on the course page with a "Watch on YouTube" link.
