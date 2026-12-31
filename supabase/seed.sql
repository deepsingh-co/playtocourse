-- ============================================================================
-- Play To Course — real channels seed data (ZERO demo videos / ZERO fake bios)
-- Run AFTER supabase/schema.sql. Idempotent: safe to re-run.
-- ============================================================================

-- 1. Remove previously seeded demo/placeholder videos (cascades their demo resources).
--    Only targets exact legacy demo slugs — never deletes real synced or admin posts.
delete from public.videos
where slug in (
  'free2027-3-ai-coding-tools',
  'hostel-skit-10-min-full-stack-app',
  'replace-day-1-build-in-public',
  'ai-ui-showcase-prompt-pack',
  'asli-sach-everyday-myths',
  'how-creators-actually-earn',
  'whatsapp-ai-trick-2027',
  'three-dev-tools-in-20-seconds',
  'full-stack-ai-app-mern-build',
  'replace-day-2-react-frontend',
  'neural-networks-visually-whiteboard',
  'creator-automation-flowchart',
  'har-shabd-100-episode-1',
  'moms-secret-training-episode-2',
  'indian-safety-dilemma-episode-1',
  'safety-quiz-game-in-python'
);

-- Migrate legacy hyphenated Instagram slugs if present
update public.channels set slug = 'unable__tech' where slug = 'unable-tech' and not exists (select 1 from public.channels where slug = 'unable__tech');
update public.channels set slug = 'deeanu_r' where slug = 'deeanu-r' and not exists (select 1 from public.channels where slug = 'deeanu_r');

-- 2. Seed ONLY the 8 real creator channels (4 Instagram + 4 YouTube).
--    Avatars and bios stay empty until synced from the live profile or uploaded in Admin.
insert into public.channels (
  slug,
  platform,
  name,
  handle,
  profile_url,
  avatar_url,
  bio,
  badge,
  accent_color,
  step1_label,
  step2_label,
  display_order,
  created_at
) values
  ('unable__tech',   'insta',   'unable__tech',   '@unable__tech',   'https://www.instagram.com/unable__tech', null, '', 'ACTIVE', '#FFE14D', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 1, '2026-12-01T09:00:00.000Z'::timestamptz),
  ('corewithdee',    'insta',   'corewithdee',    '@corewithdee',    'https://www.instagram.com/corewithdee',  null, '', 'ACTIVE', '#4BE3FF', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 2, '2026-12-01T09:05:00.000Z'::timestamptz),
  ('deeanu_r',       'insta',   'deeanu_r',       '@deeanu_r',       'https://www.instagram.com/deeanu_r',     null, '', 'ACTIVE', '#FF5C77', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 3, '2026-12-01T09:10:00.000Z'::timestamptz),
  ('heyycoder4',     'insta',   'heyycoder4',     '@heyycoder4',     'https://www.instagram.com/heyycoder4',   null, '', 'ACTIVE', '#B8F836', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 4, '2026-12-01T09:15:00.000Z'::timestamptz),
  ('unseenstorynew', 'youtube', 'unseenstorynew', '@unseenstorynew', 'https://www.youtube.com/@unseenstorynew', null, '', 'ACTIVE', '#FF5C77', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 5, '2026-12-01T09:20:00.000Z'::timestamptz),
  ('kanurols',       'youtube', 'KanurolS',       '@KanurolS',       'https://www.youtube.com/@KanurolS',       null, '', 'ACTIVE', '#B8F836', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 6, '2026-12-01T09:25:00.000Z'::timestamptz),
  ('deeanur',        'youtube', 'Deeanur',        '@Deeanur',        'https://www.youtube.com/@Deeanur',        null, '', 'ACTIVE', '#4BE3FF', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 7, '2026-12-01T09:30:00.000Z'::timestamptz),
  ('whatiftooniac',  'youtube', 'WhatIfTooniac',  '@WhatIfTooniac',  'https://www.youtube.com/@WhatIfTooniac',  null, '', 'ACTIVE', '#C8A8FF', 'STEP 1: VIDEO', 'STEP 2: RESOURCES', 8, '2026-12-01T09:35:00.000Z'::timestamptz)
on conflict (slug) do update
  set platform    = excluded.platform,
      profile_url = excluded.profile_url,
      display_order = excluded.display_order;

-- 3. After creating your single owner account in Supabase Auth, run:
--    insert into public.admin_users (email)
--    values ('YOUR_ADMIN_EMAIL_HERE')
--    on conflict (email) do nothing;
--
-- 4. Log in at /<ADMIN_SECRET_PATH>/dashboard and click "SYNC YOUTUBE VIDEOS"
--    to pull real uploaded videos from the 4 YouTube RSS feeds.
