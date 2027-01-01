-- ============================================================================
-- Play To Course — Supabase schema & strict RLS policies
-- Run this whole file once in: Supabase Dashboard -> SQL Editor -> New query
-- Safe to re-run (idempotent tables, indexes, functions, policies, buckets).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.channels (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  platform      text not null check (platform in ('insta', 'youtube')),
  name          text not null,
  handle        text not null,
  profile_url   text not null,
  avatar_url    text,
  bio           text not null default '',
  badge         text not null default 'NEW!',
  accent_color  text not null default '#FFE14D',
  step1_label   text not null default 'STEP 1: SCRIPT',
  step2_label   text not null default 'STEP 2: SKILL',
  display_order integer not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists public.videos (
  id            uuid primary key default gen_random_uuid(),
  channel_id    uuid not null references public.channels (id) on delete cascade,
  slug          text not null unique,
  title         text not null,
  video_url     text not null,
  embed_type    text not null default 'none' check (embed_type in ('youtube', 'instagram', 'none')),
  thumbnail_url text,
  blog_script   text not null default '',
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);

create index if not exists videos_channel_id_idx on public.videos (channel_id);
create index if not exists videos_published_created_idx on public.videos (is_published, created_at desc);
create index if not exists videos_video_url_idx on public.videos (video_url);

create table if not exists public.resources (
  id            uuid primary key default gen_random_uuid(),
  video_id      uuid not null references public.videos (id) on delete cascade,
  type          text not null check (type in ('link', 'pdf', 'image', 'prompt', 'skill')),
  label         text not null,
  url           text,
  content       text,
  file_name     text,
  click_count   integer not null default 0 check (click_count >= 0),
  display_order integer not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists resources_video_id_idx on public.resources (video_id, display_order);

-- Single-owner allow-list table used by public.is_admin().
-- Insert your ADMIN_EMAIL row in section 7 below. The Next.js server ALSO
-- enforces session.user.email === process.env.ADMIN_EMAIL on every admin route.
create table if not exists public.admin_users (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. Helper functions (SECURITY DEFINER, hardened search_path)
-- ----------------------------------------------------------------------------

-- True ONLY when the authenticated JWT's email matches a row in public.admin_users.
-- Note: If you prefer a literal email check inside SQL instead of admin_users,
-- replace the body with:
--   select lower(coalesce(auth.jwt() ->> 'email', '')) = lower('<ADMIN_EMAIL>');
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Public helper so visitors can only read resources belonging to published videos.
create or replace function public.is_video_published(p_video_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.videos v
    where v.id = p_video_id and v.is_published = true
  );
$$;

revoke all on function public.is_video_published(uuid) from public;
grant execute on function public.is_video_published(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ----------------------------------------------------------------------------

alter table public.channels    enable row level security;
alter table public.videos      enable row level security;
alter table public.resources   enable row level security;
alter table public.admin_users enable row level security;

-- channels: anon/public SELECT only; owner INSERT/UPDATE/DELETE
drop policy if exists "channels_public_read" on public.channels;
create policy "channels_public_read"
  on public.channels for select
  to anon, authenticated
  using (true);

drop policy if exists "channels_admin_write" on public.channels;
drop policy if exists "channels_admin_insert" on public.channels;
drop policy if exists "channels_admin_update" on public.channels;
drop policy if exists "channels_admin_delete" on public.channels;
create policy "channels_admin_insert"
  on public.channels for insert
  to authenticated
  with check (public.is_admin());
create policy "channels_admin_update"
  on public.channels for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy "channels_admin_delete"
  on public.channels for delete
  to authenticated
  using (public.is_admin());

-- videos: anon/public SELECT published rows only; owner full access
drop policy if exists "videos_public_read_published" on public.videos;
create policy "videos_public_read_published"
  on public.videos for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "videos_admin_all" on public.videos;
drop policy if exists "videos_admin_select" on public.videos;
drop policy if exists "videos_admin_insert" on public.videos;
drop policy if exists "videos_admin_update" on public.videos;
drop policy if exists "videos_admin_delete" on public.videos;
create policy "videos_admin_select"
  on public.videos for select
  to authenticated
  using (public.is_admin());
create policy "videos_admin_insert"
  on public.videos for insert
  to authenticated
  with check (public.is_admin());
create policy "videos_admin_update"
  on public.videos for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy "videos_admin_delete"
  on public.videos for delete
  to authenticated
  using (public.is_admin());

-- resources: anon/public SELECT on resources of published videos; owner full access
drop policy if exists "resources_public_read_published" on public.resources;
create policy "resources_public_read_published"
  on public.resources for select
  to anon, authenticated
  using (public.is_video_published(video_id));

drop policy if exists "resources_admin_all" on public.resources;
drop policy if exists "resources_admin_select" on public.resources;
drop policy if exists "resources_admin_insert" on public.resources;
drop policy if exists "resources_admin_update" on public.resources;
drop policy if exists "resources_admin_delete" on public.resources;
create policy "resources_admin_select"
  on public.resources for select
  to authenticated
  using (public.is_admin());
create policy "resources_admin_insert"
  on public.resources for insert
  to authenticated
  with check (public.is_admin());
create policy "resources_admin_update"
  on public.resources for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy "resources_admin_delete"
  on public.resources for delete
  to authenticated
  using (public.is_admin());

-- admin_users: authenticated users can only check their OWN row;
-- nobody can enumerate or mutate admin_users via the API.
drop policy if exists "admin_users_self_read" on public.admin_users;
create policy "admin_users_self_read"
  on public.admin_users for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ----------------------------------------------------------------------------
-- 4. Table privileges (defense in depth on top of RLS)
-- ----------------------------------------------------------------------------

revoke all on table public.channels, public.videos, public.resources, public.admin_users from anon;
revoke insert, update, delete, truncate on table public.channels, public.videos, public.resources, public.admin_users from authenticated;

grant select on table public.channels, public.videos, public.resources to anon, authenticated;
grant select on table public.admin_users to authenticated;
grant insert, update, delete on table public.channels, public.videos, public.resources to authenticated;

-- service_role (server-only privileged client used for YouTube RSS sync) bypasses RLS,
-- but still needs explicit table privileges.
grant select, insert, update, delete on table public.channels, public.videos, public.resources to service_role;
grant select on table public.admin_users to service_role;

-- ----------------------------------------------------------------------------
-- 5. Public click-tracking RPC
--    increment_resource_click(resource_id uuid) — the ONLY anonymous write allowed.
-- ----------------------------------------------------------------------------

create or replace function public.increment_resource_click(resource_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.resources r
  set click_count = r.click_count + 1
  where r.id = resource_id
    and exists (
      select 1 from public.videos v
      where v.id = r.video_id and v.is_published = true
    );
$$;

revoke all on function public.increment_resource_click(uuid) from public;
grant execute on function public.increment_resource_click(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. Storage bucket: ptc-resources (PDFs, images, .md/.skill/.zip skill files)
--    Public read, strictly admin-only insert/update/delete.
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('ptc-resources', 'ptc-resources', true, 26214400)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "ptc_resources_public_read" on storage.objects;
create policy "ptc_resources_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'ptc-resources');

drop policy if exists "ptc_resources_admin_insert" on storage.objects;
create policy "ptc_resources_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'ptc-resources' and public.is_admin());

drop policy if exists "ptc_resources_admin_update" on storage.objects;
create policy "ptc_resources_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'ptc-resources' and public.is_admin())
  with check (bucket_id = 'ptc-resources' and public.is_admin());

drop policy if exists "ptc_resources_admin_delete" on storage.objects;
create policy "ptc_resources_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'ptc-resources' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 6b. Storage bucket: ptc-avatars (real creator profile pictures)
--     Public read, strictly admin-only insert/update/delete.
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('ptc-avatars', 'ptc-avatars', true, 5242880)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "ptc_avatars_public_read" on storage.objects;
create policy "ptc_avatars_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'ptc-avatars');

drop policy if exists "ptc_avatars_admin_insert" on storage.objects;
create policy "ptc_avatars_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'ptc-avatars' and public.is_admin());

drop policy if exists "ptc_avatars_admin_update" on storage.objects;
create policy "ptc_avatars_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'ptc-avatars' and public.is_admin())
  with check (bucket_id = 'ptc-avatars' and public.is_admin());

drop policy if exists "ptc_avatars_admin_delete" on storage.objects;
create policy "ptc_avatars_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'ptc-avatars' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Single-Owner Admin Bootstrap (MANUAL — run once after creating Auth user)
-- ----------------------------------------------------------------------------
-- 1) Supabase Dashboard -> Authentication -> Users -> Add user
--    Create ONE user with your exact ADMIN_EMAIL and a strong password.
-- 2) Authentication -> Providers -> Email: disable "Allow new users to sign up".
-- 3) Allow-list that exact email for RLS writes:
--
--    insert into public.admin_users (email)
--    values ('YOUR_ADMIN_EMAIL_HERE')
--    on conflict (email) do nothing;
--
-- 4) Optional (Recommended): Log into /<ADMIN_SECRET_PATH>/security and enroll
--    your Authenticator app (TOTP 2FA via Supabase MFA).
-- ----------------------------------------------------------------------------
