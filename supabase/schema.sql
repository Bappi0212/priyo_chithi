-- =============================================================================
-- Priyo Chithi (priyochithi.com) - Supabase schema
--
-- Paste this whole file into the Supabase SQL editor and run it. It is
-- idempotent: running it again changes nothing that is already in place.
--
-- How the app uses it
--   * The Next.js server is the ONLY client. It talks to Supabase with the
--     service_role key, which bypasses Row Level Security. The browser never
--     receives a Supabase key and never calls Supabase directly.
--   * Everything below the tables is therefore defence in depth: if the anon
--     key ever leaks, or someone points a client at the project, they get the
--     same read-only view of live invitations that the public pages show, and
--     nothing else.
--
-- Contents
--   1. Tables            invitations, guest_wishes, site_settings
--   2. Triggers          updated_at maintenance
--   3. View              invitation_wish_stats (admin dashboard aggregates)
--   4. Privileges + RLS  deliberate, minimal public read access
--   5. Storage           public "invitations" image bucket
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

-- ids are text on purpose: the app generates UUID strings itself (so the local
-- JSON adapter and this one behave identically) and the seeded showcase rows
-- keep fixed, readable ids.
create table if not exists public.invitations (
  id          text primary key,
  -- URL path segment: priyochithi.com/{slug}. Lowercase words joined by single
  -- hyphens, 3-60 characters (mirrors lib/slug.ts). Reserved words such as
  -- "admin" or "api" are rejected by the application, not here, so the list can
  -- change without a migration.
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
  -- Private admin memo (client phone, package, payment...). Never public:
  -- see the column-level grants in section 4.
  admin_note  text not null default '',
  -- The whole InvitationContent object (lib/types.ts). The app normalises it on
  -- every read, so old rows keep working when new fields are added.
  content     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint invitations_slug_key unique (slug),
  constraint invitations_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60
  ),
  constraint invitations_type_check check (
    type in ('wedding', 'birthday_invite', 'birthday_wish')
  ),
  -- Each type ships exactly two themes (THEMES_BY_TYPE in lib/types.ts).
  constraint invitations_theme_check check (
    (type = 'wedding'         and theme in ('royal_maroon', 'emerald_ivory')) or
    (type = 'birthday_invite' and theme in ('pastel_joy', 'midnight_gold'))   or
    (type = 'birthday_wish'   and theme in ('rose_letter', 'starry_night'))
  ),
  constraint invitations_title_length check (char_length(title) <= 120),
  constraint invitations_admin_note_length check (char_length(admin_note) <= 1000),
  constraint invitations_content_is_object check (jsonb_typeof(content) = 'object')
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
  created_at     timestamptz not null default now(),

  constraint guest_wishes_name_length check (char_length(btrim(name)) between 1 and 60),
  constraint guest_wishes_attending_check check (attending in ('yes', 'no', 'unspecified')),
  constraint guest_wishes_guest_count_check check (guest_count between 0 and 20),
  constraint guest_wishes_message_length check (char_length(message) <= 500)
);

-- Exactly one row (id = 1): the business settings edited in /admin/settings.
create table if not exists public.site_settings (
  id               integer primary key default 1,
  -- Digits only, with country code, e.g. 8801712345678.
  whatsapp_number  text not null default '8801700000000',
  facebook_url     text not null default 'https://www.facebook.com/priyochithi',
  domain           text not null default 'priyochithi.com',
  -- { birthday_wish, birthday_invite, wedding_standard, wedding_royal } in BDT.
  prices           jsonb not null default
    '{"birthday_wish": 200, "birthday_invite": 400, "wedding_standard": 700, "wedding_royal": 1500}'::jsonb,
  -- Set once the three showcase invitations have been seeded, so demos an admin
  -- deliberately deleted are never resurrected.
  seeded_at        timestamptz,
  updated_at       timestamptz not null default now(),

  constraint site_settings_single_row check (id = 1),
  constraint site_settings_whatsapp_check check (whatsapp_number ~ '^[0-9]{0,20}$'),
  constraint site_settings_facebook_length check (char_length(facebook_url) <= 600),
  constraint site_settings_domain_length check (char_length(domain) <= 253),
  constraint site_settings_prices_is_object check (jsonb_typeof(prices) = 'object')
);

-- Query patterns:
--   * admin list and landing showcase: invitations newest first (id breaks ties
--     so offset/range pagination is stable)
--   * wish wall / RSVP list: one invitation's wishes, newest first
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

-- Trigger functions cannot be called through the API, but nobody except the
-- table owner needs to execute this one either.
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
-- so PostgREST returns JSON numbers (bigint would be fine too, but this keeps
-- the contract obvious). security_invoker makes the view run with the caller's
-- privileges and RLS instead of the view owner's, so it can never be used to
-- read around the policies below.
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
--
-- Two independent layers protect the data, so a mistake in one is not fatal:
--   (a) table/column privileges decide WHICH columns a role may touch at all;
--   (b) RLS policies decide WHICH ROWS it may see.
-- The Supabase defaults grant every privilege on new public tables to anon and
-- authenticated, so we revoke first and then grant back only what is intended.

alter table public.invitations   enable row level security;
alter table public.guest_wishes  enable row level security;
alter table public.site_settings enable row level security;

revoke all on public.invitations, public.guest_wishes, public.site_settings,
              public.invitation_wish_stats
  from anon, authenticated;

-- The server (service_role) bypasses RLS but still needs table privileges.
grant all on public.invitations, public.guest_wishes, public.site_settings,
             public.invitation_wish_stats
  to service_role;

-- Public read access, column by column.
--   invitations: every column EXCEPT admin_note. Revoking the table-wide SELECT
--     above and granting an explicit column list means `select admin_note` (or
--     `select *`) with the anon key fails with "permission denied", so the
--     private memo can never be read without the service key. A column-level
--     grant is used instead of RLS because RLS cannot hide single columns.
--   guest_wishes: all columns - the public wish wall shows them anyway.
--   site_settings: business contact details and prices; seeded_at is internal.
grant select (id, slug, type, theme, title, is_active, expires_at, is_demo,
              content, created_at, updated_at)
  on public.invitations to anon, authenticated;
grant select on public.guest_wishes to anon, authenticated;
grant select (id, whatsapp_number, facebook_url, domain, prices, updated_at)
  on public.site_settings to anon, authenticated;

-- invitation_wish_stats is admin-only: no grant for anon/authenticated.

-- There are deliberately NO insert/update/delete policies and NO such grants for
-- anon or authenticated: every write goes through the server with the
-- service_role key. Guests submit RSVPs and wishes through the app's own API
-- route (which validates and rate-limits), not straight to the database.

-- Live invitations only: active and not past their expiry. Paused and expired
-- pages stay invisible even to someone holding the anon key.
drop policy if exists "Public can read live invitations" on public.invitations;
create policy "Public can read live invitations"
  on public.invitations
  for select
  to anon, authenticated
  using (is_active and (expires_at is null or expires_at > now()));

-- Wishes follow their invitation: only wishes of live invitations are readable.
-- The liveness test is repeated here (instead of relying on the invitations
-- policy applying to the sub-select) so this policy stands on its own.
drop policy if exists "Public can read wishes of live invitations" on public.guest_wishes;
create policy "Public can read wishes of live invitations"
  on public.guest_wishes
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = guest_wishes.invitation_id
        and i.is_active
        and (i.expires_at is null or i.expires_at > now())
    )
  );

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (id = 1);


-- -----------------------------------------------------------------------------
-- 5. Storage: public image bucket
-- -----------------------------------------------------------------------------

-- Uploaded photos live at invitations/<yyyy>/<mm>/<random>.<ext> and are shown
-- on public pages, so the bucket is public: objects are served by URL
-- (/storage/v1/object/public/invitations/...) with no policy involved.
-- The server uploads with the service_role key, which bypasses storage RLS.
--
-- Do NOT add policies on storage.objects for this bucket. With RLS on and no
-- policies, anonymous and signed-in users can neither list, upload, overwrite
-- nor delete objects through the API - which is exactly what we want.
--
-- Limits mirror UPLOAD in lib/constants.ts: 4 MiB per file, WebP/JPEG/PNG only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitations',
  'invitations',
  true,
  4194304,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
