-- =============================================================================
-- Priyo Chithi (priyochithi.com) - Supabase schema
--
-- Fresh project: run this file FIRST. In the Supabase dashboard open
-- SQL Editor -> New query, paste the whole file and click Run.
-- Optional second file: supabase/seed.sql (demo pages + default settings; the
-- app also adds them by itself on its first request).
--
-- Safe to re-run: it never drops a table, column or row. A re-run re-applies
-- the CHECK constraints, column defaults, trigger, view, privileges, RLS and
-- the storage bucket settings below, so the database converges on this file.
-- The SQL Editor may warn that the query contains destructive operations:
-- that is the "drop ... if exists" lines, which only replace this file's own
-- constraints, triggers and old policies. Confirm and run it.
--
-- Requirements: Postgres 15+ (every new Supabase project) and the Data API
-- switched ON (Project Settings -> Data API). The file sets every privilege it
-- needs itself, so it works whether "Automatically expose new tables" is on or
-- off.
--
-- How the app uses it
--   * The Next.js server is the ONLY client. It connects with the secret key
--     (SUPABASE_SERVICE_ROLE_KEY: an sb_secret_... key or the legacy
--     service_role key), which acts as the service_role and bypasses Row Level
--     Security. The browser never receives a Supabase key.
--   * The publishable (anon) key is not used and gets NO access to any table or
--     view here. Public pages read through the server, which looks invitations
--     up by their exact slug and hides paused or expired ones; giving the anon
--     key read access would instead let anyone list every client's invitation
--     and its guest wishes.
--
-- Contents
--   1. Tables            invitations, guest_wishes, site_settings
--   2. Triggers          updated_at maintenance
--   3. View              invitation_wish_stats (admin dashboard aggregates)
--   4. Privileges + RLS  server-only access
--   5. Storage           public "invitations" bucket (photos and voiceover audio)
--   6. Reload the Data API schema cache
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

-- ids are text on purpose: the app generates UUID strings itself (so the local
-- JSON adapter and this one behave identically) and the seeded showcase rows
-- keep fixed, readable ids.
create table if not exists public.invitations (
  id          text primary key,
  -- URL path segment: priyochithi.com/{slug}. Reserved words such as "admin" or
  -- "api" are rejected by the application, not here, so the list can change
  -- without a migration. Format rules: see the CHECK constraints below.
  slug        text not null,
  type        text not null,
  theme       text not null,
  title       text not null default '',
  -- A paused link shows a branded "unavailable" page.
  is_active   boolean not null default true,
  -- NULL = never expires.
  expires_at  timestamptz,
  -- Seeded showcase pages featured on the landing page.
  is_demo     boolean not null default false,
  -- Private admin memo (client phone, package, payment...). Only the server
  -- reads it and it is stripped before any public page is rendered.
  admin_note  text not null default '',
  -- The whole InvitationContent object (lib/types.ts). The app normalises it on
  -- every read, so old rows keep working when new fields are added.
  content     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  -- The app upserts the demos with onConflict "slug" and recognises a taken
  -- slug by this constraint's name, so keep both the constraint and its name.
  constraint invitations_slug_key unique (slug)
);

create table if not exists public.guest_wishes (
  id             text primary key,
  -- Deleting an invitation deletes its wishes (deleteInvitation relies on this).
  invitation_id  text not null references public.invitations (id) on delete cascade,
  name           text not null,
  -- 'unspecified' is stored when RSVP is switched off (wish-only submissions).
  attending      text not null default 'unspecified',
  guest_count    integer not null default 0,
  message        text not null default '',
  created_at     timestamptz not null default now()
);

-- Exactly one row (id = 1): the business settings edited in /admin/settings.
create table if not exists public.site_settings (
  id               integer primary key default 1,
  -- Digits only, with country code, e.g. 8801712345678.
  whatsapp_number  text not null default '8801302170212',
  facebook_url     text not null default 'https://www.facebook.com/priyochithibd',
  domain           text not null default 'priyochithi.com',
  -- { birthday_wish, birthday_invite, wedding_standard, wedding_royal } in BDT.
  prices           jsonb not null default
    '{"birthday_wish": 200, "birthday_invite": 400, "wedding_standard": 700, "wedding_royal": 1500}'::jsonb,
  -- Set once the three showcase invitations have been seeded, so demos an admin
  -- deliberately deleted are never resurrected.
  seeded_at        timestamptz,
  updated_at       timestamptz not null default now()
);

-- Columns added after the first release go here as
-- "alter table ... add column if not exists ...", so a re-run adds them to an
-- existing database. (None so far.)

-- Column defaults that changed after the first release, re-applied so a re-run
-- updates an existing database too. Defaults only fill columns an insert
-- leaves out; they never change existing rows (edit those in /admin/settings).
alter table public.site_settings
  alter column whatsapp_number set default '8801302170212',
  alter column facebook_url    set default 'https://www.facebook.com/priyochithibd';

-- CHECK constraints. They are (re)declared here rather than inside
-- CREATE TABLE so a re-run applies any change to them. Each ALTER is atomic
-- and only checks existing rows, so it cannot lose data. Limits equal the
-- app's limits (lib/constants.ts LIMITS, lib/slug.ts, THEMES_BY_TYPE in
-- lib/types.ts); char_length counts characters the same way the app's
-- validation does.
alter table public.invitations
  drop constraint if exists invitations_slug_format,
  add constraint invitations_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60
  ),
  drop constraint if exists invitations_type_check,
  add constraint invitations_type_check check (
    type in ('wedding', 'birthday_invite', 'birthday_wish')
  ),
  -- Each type ships exactly two themes.
  drop constraint if exists invitations_theme_check,
  add constraint invitations_theme_check check (
    (type = 'wedding'         and theme in ('royal_maroon', 'emerald_ivory')) or
    (type = 'birthday_invite' and theme in ('pastel_joy', 'midnight_gold'))   or
    (type = 'birthday_wish'   and theme in ('rose_letter', 'starry_night'))
  ),
  drop constraint if exists invitations_title_length,
  add constraint invitations_title_length check (char_length(title) <= 120),
  drop constraint if exists invitations_admin_note_length,
  add constraint invitations_admin_note_length check (char_length(admin_note) <= 1000),
  drop constraint if exists invitations_content_is_object,
  add constraint invitations_content_is_object check (jsonb_typeof(content) = 'object');

alter table public.guest_wishes
  drop constraint if exists guest_wishes_name_length,
  add constraint guest_wishes_name_length check (char_length(btrim(name)) between 1 and 60),
  drop constraint if exists guest_wishes_attending_check,
  add constraint guest_wishes_attending_check check (attending in ('yes', 'no', 'unspecified')),
  drop constraint if exists guest_wishes_guest_count_check,
  add constraint guest_wishes_guest_count_check check (guest_count between 0 and 20),
  drop constraint if exists guest_wishes_message_length,
  add constraint guest_wishes_message_length check (char_length(message) <= 500);

alter table public.site_settings
  drop constraint if exists site_settings_single_row,
  add constraint site_settings_single_row check (id = 1),
  drop constraint if exists site_settings_whatsapp_check,
  add constraint site_settings_whatsapp_check check (whatsapp_number ~ '^[0-9]{0,20}$'),
  drop constraint if exists site_settings_facebook_length,
  add constraint site_settings_facebook_length check (char_length(facebook_url) <= 600),
  drop constraint if exists site_settings_domain_length,
  add constraint site_settings_domain_length check (char_length(domain) <= 253),
  drop constraint if exists site_settings_prices_is_object,
  add constraint site_settings_prices_is_object check (jsonb_typeof(prices) = 'object');

-- Query patterns:
--   * admin list and landing showcase: invitations newest first (id breaks ties
--     so offset/range pagination is stable)
--   * wish wall / RSVP list / stats: one invitation's wishes, newest first
--     (this index also covers the foreign key)
-- Lookups by slug and by id are served by the unique index and the primary key.
create index if not exists invitations_created_at_idx
  on public.invitations (created_at desc, id desc);

create index if not exists guest_wishes_invitation_created_idx
  on public.guest_wishes (invitation_id, created_at desc, id desc);


-- -----------------------------------------------------------------------------
-- 2. updated_at maintenance
-- -----------------------------------------------------------------------------

-- search_path is pinned to empty so the function cannot be hijacked through a
-- schema earlier on the caller's path; now() lives in pg_catalog, which is
-- always searched.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Only fired by the triggers below (EXECUTE is not checked when a trigger
-- fires), so nobody needs to call it directly.
revoke all on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists invitations_set_updated_at on public.invitations;
create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- 3. Admin dashboard aggregates
-- -----------------------------------------------------------------------------

-- One row per invitation that has at least one wish. Counts are cast to integer
-- so the API returns JSON numbers. security_invoker makes the view run with the
-- caller's privileges and RLS instead of the view owner's, so it can never be
-- used to read around section 4.
create or replace view public.invitation_wish_stats
with (security_invoker = on)
as
select
  invitation_id,
  count(*)::integer                                                  as total,
  (count(*) filter (where attending = 'yes'))::integer               as attending_yes,
  (count(*) filter (where attending = 'no'))::integer                as attending_no,
  coalesce(sum(guest_count) filter (where attending = 'yes'), 0)::integer as guests
from public.guest_wishes
group by invitation_id;


-- -----------------------------------------------------------------------------
-- 4. Privileges and Row Level Security
-- -----------------------------------------------------------------------------

-- The server (service_role) bypasses RLS but still needs privileges. They are
-- granted explicitly because new projects no longer grant them by default.
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.invitations, public.guest_wishes, public.site_settings
  to service_role;
grant select on public.invitation_wish_stats to service_role;

-- The publishable/anon key (anon) and signed-in users (authenticated) get no
-- access at all. Revoking table privileges also removes column privileges,
-- including the public read grants an earlier version of this file created.
revoke all on public.invitations, public.guest_wishes, public.site_settings,
              public.invitation_wish_stats
  from anon, authenticated;

-- RLS as a second lock: with RLS on and no policy, anon and authenticated see
-- no rows even if a privilege is granted by mistake later. The Security
-- Advisor's "RLS Enabled No Policy" notice for these three tables is expected.
alter table public.invitations   enable row level security;
alter table public.guest_wishes  enable row level security;
alter table public.site_settings enable row level security;

-- Remove the public read policies of an earlier version of this file.
drop policy if exists "Public can read live invitations" on public.invitations;
drop policy if exists "Public can read wishes of live invitations" on public.guest_wishes;
drop policy if exists "Public can read site settings" on public.site_settings;


-- -----------------------------------------------------------------------------
-- 5. Storage: public bucket for photos and voiceover audio
-- -----------------------------------------------------------------------------

-- Uploaded photos and voiceover recordings (birthday wish pages) are stored as
-- invitations/<yyyy>/<mm>/<random>.<ext>.
-- Nothing has to be set up in the Storage dashboard:
--   * Uploads and deletes: the server does them with the secret key, which
--     skips storage policies.
--   * Showing images: the bucket is public, so anyone can open an image by its
--     exact URL (/storage/v1/object/public/invitations/...). That is the
--     "public read"; it needs no policy. Voiceover audio is played straight
--     from its public URL, so it relies on the same public read.
--   * Deliberately NO policies on storage.objects. A public read (SELECT)
--     policy would let anyone holding the publishable key LIST and download
--     every photo and recording in the bucket, including those of unpublished,
--     paused or expired invitations. Do not add one.
--
-- Limits match UPLOAD in lib/constants.ts: bucket "invitations", 4 MiB per
-- file (4194304 = UPLOAD.maxBytes = UPLOAD.audio.maxBytes), and these types:
--   images  WebP, JPEG, PNG
--   audio   MP3 (audio/mpeg), M4A (audio/mp4, audio/x-m4a), WAV (audio/wav,
--           audio/x-wav). The app stores audio/mpeg, audio/mp4 and audio/wav;
--           the x- spellings are listed so a client-reported alias never
--           blocks an upload.
-- An older copy of this file allowed images only: re-run this file once so
-- the bucket accepts voiceover recordings. A re-run resets these settings. If
-- this insert is ever rejected, create a public bucket named "invitations" in
-- the dashboard (Storage -> New bucket) with the same limits and types.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitations',
  'invitations',
  true,
  4194304,
  array[
    'image/webp', 'image/jpeg', 'image/png',
    'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/x-wav'
  ]
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;


-- -----------------------------------------------------------------------------
-- 6. Make the Data API see the new tables right away
-- -----------------------------------------------------------------------------

notify pgrst, 'reload schema';
