-- ============================================================================
-- Play To Course — Supabase schema
-- Run this whole file once in: Supabase Dashboard → SQL Editor → New query
-- Safe to re-run (idempotent policies / functions / bucket).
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
  step1_label   text not null default 'STEP 1: BLOG',
  step2_label   text not null default 'STEP 2: RESOURCES',
  display_order integer not null default 0,
  created_at    timestamptz not null default now()
);

-- One row in "videos" = one creator video + its blog post + attached resources.
create table if not exists public.videos (
  id            uuid primary key default gen_random_uuid(),
  channel_id    uuid not null references public.channels (id) on delete cascade,
  slug          text not null unique,
  title         text not null,
  video_url     text not null,
  embed_type    text not null default 'none' check (embed_type in ('youtube', 'instagram', 'none')),
  thumbnail_url text,
  excerpt       text not null default '',
  blog_content  text not null default '',
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);

-- Upgrade path for databases created by an earlier build (blog_script → blog_content + excerpt).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'videos' and column_name = 'blog_script'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'videos' and column_name = 'blog_content'
  ) then
    alter table public.videos rename column blog_script to blog_content;
  end if;
end $$;

alter table public.videos add column if not exists blog_content text not null default '';
alter table public.videos add column if not exists excerpt text not null default '';

-- Contact form inbox: visitors may only INSERT new unread messages; only admins can read them.
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 100),
  email      text not null check (char_length(email) between 5 and 160),
  subject    text not null check (char_length(subject) between 2 and 160),
  message    text not null check (char_length(message) between 5 and 3000),
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

create index if not exists videos_channel_id_idx on public.videos (channel_id);
create index if not exists videos_published_created_idx on public.videos (is_published, created_at desc);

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

-- Allow-list of admin emails. The app ALSO checks ADMIN_EMAIL on the server;
-- this table is the database-side gate (used by public.is_admin()).
create table if not exists public.admin_users (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. Helper functions (SECURITY DEFINER, hardened search_path)
-- ----------------------------------------------------------------------------

-- True when the signed-in JWT's email is present in public.admin_users.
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

-- Used by the public read policy on resources so visitors only ever see
-- resources that belong to a published video.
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
-- 3. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.channels         enable row level security;
alter table public.videos           enable row level security;
alter table public.resources        enable row level security;
alter table public.admin_users      enable row level security;
alter table public.contact_messages enable row level security;

-- channels: public read, admin-only writes
drop policy if exists "channels_public_read" on public.channels;
create policy "channels_public_read"
  on public.channels for select
  to anon, authenticated
  using (true);

drop policy if exists "channels_admin_write" on public.channels;
create policy "channels_admin_write"
  on public.channels for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- videos: public sees published rows only, admins can do everything
drop policy if exists "videos_public_read_published" on public.videos;
create policy "videos_public_read_published"
  on public.videos for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "videos_admin_all" on public.videos;
create policy "videos_admin_all"
  on public.videos for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- resources: public sees resources of published videos only, admins manage all
drop policy if exists "resources_public_read_published" on public.resources;
create policy "resources_public_read_published"
  on public.resources for select
  to anon, authenticated
  using (public.is_video_published(video_id));

drop policy if exists "resources_admin_all" on public.resources;
create policy "resources_admin_all"
  on public.resources for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- admin_users: a signed-in user may only check their OWN allow-list row;
-- nobody can list admins or write to the table through the API.
drop policy if exists "admin_users_self_read" on public.admin_users;
create policy "admin_users_self_read"
  on public.admin_users for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- contact_messages: anyone may submit a message, only admins can read/update/delete.
-- The insert check forces is_read = false so visitors cannot pre-mark their own message as read.
drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check (is_read = false);

drop policy if exists "contact_messages_admin_all" on public.contact_messages;
create policy "contact_messages_admin_all"
  on public.contact_messages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Table privileges (defence in depth on top of RLS)
-- ----------------------------------------------------------------------------

revoke all on table public.channels, public.videos, public.resources, public.admin_users, public.contact_messages from anon;
revoke insert, update, delete, truncate on table public.channels, public.videos, public.resources, public.admin_users, public.contact_messages from authenticated;

grant select on table public.channels, public.videos, public.resources to anon, authenticated;
grant insert on table public.contact_messages to anon, authenticated;
grant select on table public.admin_users to authenticated;
grant insert, update, delete on table public.channels, public.videos, public.resources, public.contact_messages to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Public click-tracking RPC
--    increment_resource_click(resource_id uuid) — the ONLY write a visitor can cause.
--    Increments click_count for resources that belong to a published video.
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
-- 6. Storage bucket: ptc-resources (public read, admin-only writes)
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('ptc-resources', 'ptc-resources', true, 15728640)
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
-- 7. Admin bootstrap (MANUAL — do this once)
-- ----------------------------------------------------------------------------
-- 1) Supabase Dashboard → Authentication → Users → Add user
--    Enter the SAME email you will put in ADMIN_EMAIL, set a strong password.
--    (Recommended: disable public sign-ups in Authentication → Providers → Email.)
-- 2) Allow-list that email for database writes:
--
--    insert into public.admin_users (email)
--    values ('YOUR_ADMIN_EMAIL_HERE')
--    on conflict (email) do nothing;
--
-- The app will refuse admin login unless the account email equals ADMIN_EMAIL
-- AND exists in public.admin_users.
-- ----------------------------------------------------------------------------
