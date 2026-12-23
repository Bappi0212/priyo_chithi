# Priyo Chithi — প্রিয় চিঠি

Digital invitation and celebration pages for Bangladeshi weddings and birthdays
(`priyochithi.com`). One admin builds a page per client; guests open it from
WhatsApp or Messenger, break the wax seal on an envelope, and read the letter.

Built with Next.js 16 (App Router, Cache Components), React 19, TypeScript,
Tailwind CSS 4, framer-motion and zod.

## Quick start

```bash
npm install
npm run dev
```

With no configuration the app runs in **local mode**: data lives in
`data/priyochithi-db.json`, uploads in `public/uploads/`, and three showcase
pages are seeded on first run.

| What | URL |
| --- | --- |
| Landing page | <http://localhost:3000/> |
| Wedding demo | <http://localhost:3000/rony-sadia> |
| Birthday invitation demo | <http://localhost:3000/arian-5th> |
| Birthday wish demo | <http://localhost:3000/happy-bday-tania> |
| Admin panel | <http://localhost:3000/admin/login> |

The admin password in development is `priyochithi2026`. It is accepted only by
`next dev`; a production server refuses to log anyone in until
`ADMIN_PASSWORD` is set.

## Page types and themes

| Type | Themes |
| --- | --- |
| Marriage invitation (`wedding`) | `royal_maroon`, `emerald_ivory` |
| Birthday invitation (`birthday_invite`) | `pastel_joy`, `midnight_gold` |
| Birthday wish letter (`birthday_wish`) | `rose_letter`, `starry_night` |

Every page opens on an animated envelope, can play ambient music, and ends
with a guest wish wall. Wedding and birthday invitations add a live countdown,
event cards with Google Maps and calendar downloads, a gallery and RSVP. The
wish letter adds a polaroid gallery and a candle-blowing surprise note, and
can carry a voiceover: an MP3 that reads the letter aloud, with an SRT file
that highlights each phrase as it is spoken (tap a phrase to jump there).
Background music is lowered while the voice plays.

## Environment variables

Copy `.env.example` to `.env.local`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin, e.g. `https://priyochithi.com`. Needed **at build time** so canonical URLs and share-card images are absolute. On Vercel the production domain is used when this is unset. |
| `ADMIN_PASSWORD` | Admin password. Required in production. |
| `SESSION_SECRET` | Optional key for signing the session cookie. Defaults to a key derived from the password. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL, base only: `https://<project-ref>.supabase.co`. Read **at build time**: rebuild or redeploy after changing it. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key (`sb_secret_…`) or the legacy `service_role` key. Server-only secret; never give it a `NEXT_PUBLIC_` prefix. The publishable/anon key is not needed. |

Setting both Supabase variables switches storage from the local JSON file to
Supabase automatically. With only one of them set the app stays in local mode
and logs which variable is missing.

## Going live: Supabase + Vercel

1. **Create the database.** In a new Supabase project open **SQL Editor →
   New query**, paste the whole of `supabase/schema.sql` and click **Run**. It
   creates the tables, indexes, privileges and row-level security, and the
   public `invitations` storage bucket. Nothing else has to be set up in the
   dashboard: public images load by URL without any storage policy, and the
   server uploads with the secret key. The file is safe to re-run. If the
   editor warns about destructive operations, confirm: only the file's own
   constraints, triggers and old policies are dropped and re-created, never a
   table or a row. Keep the Data API switched on (Project Settings → Data API),
   as it is by default.
2. **Demo pages (optional).** Run `supabase/seed.sql` the same way to add the
   three showcase pages, their sample wishes and the default settings right
   away. Without it the app adds the same content on its first request. It
   never overwrites existing rows.
3. **Set the environment.** In `.env.local`, or in Vercel's project settings,
   add `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
   `ADMIN_PASSWORD` and `NEXT_PUBLIC_SITE_URL` (your domain).
4. **Deploy.** Sign in at `/admin/login` and check the WhatsApp number,
   Facebook page and prices in `/admin/settings` (new databases start with the
   defaults in `lib/constants.ts`). If the tables are missing or the key is
   wrong, the admin pages say so.

Local mode cannot persist on serverless hosting (the filesystem is read-only),
so a deployment without the Supabase variables is read-only.

### Personal pages

`/priya-pori` is a personal birthday letter with a synchronised voiceover. It
is stored in the database like any client page: it is not a demo, it is hidden
from the landing showcase and the sitemap, and it is `noindex`. Its sources are
`scripts/priya-pori/content.json` (the sender's text, never edited by hand),
`public/invitations/priya-pori/` (photos) and `public/audio/priya-pori/` (the
MP3 and its SRT). `npm run page:priya-pori -- --apply` re-applies the page to
the local database and to Supabase (use `--local` or `--supabase` for just one,
or no flag to only regenerate the SQL). `supabase/priya-pori.sql` does the same
from the Supabase SQL editor; run it after `schema.sql`. Re-applying restores
the page's content but keeps its paused/expiry state and private note.

Privacy: everything in `public/` (the photos, `voice.mp3`, `voice.srt`) is
served at a fixed URL to anyone who knows it, even while the page is paused or
expired, and it is committed to git. Keep the repository private. For media
that should not be guessable, upload it through the studio, where files get
random names.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (prerenders the landing page and the three showcase pages) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run voice:report` | Check how a letter lines up with its SRT (defaults to the `/priya-pori` files; `--content`, `--srt`, `--pauses`). Exits 1 if a check fails |
| `npm run page:priya-pori` | Rebuild `supabase/priya-pori.sql` from `scripts/priya-pori/content.json`; add `-- --apply` to upsert the page into the local database and Supabase |
| `npm run db:seed-sql` | Regenerate `supabase/seed.sql` after editing `lib/seed/demo-content.ts` or the default settings (needs Node 22.18+ or 24+) |

## Project layout

```
app/
  page.tsx                  landing page
  [slug]/                   public invitation route + share metadata
  admin/                    login, dashboard, wishes, settings, studio, preview
  api/                      admin API, upload, guest wishes, calendar files
  og/[slug]/[version]/      share-card images (JPEG)
  uploads/[...path]/        serves uploads (images, audio) added after a build (local mode)
components/
  invitation/               envelope, audio, sections, the three templates
  admin/                    admin panel and studio
  landing/  ui/  ornaments/  brand/  art/  icons/
lib/
  types.ts  themes.ts  bn.ts  invitation.ts  validation.ts
  storage/                  local JSON adapter, Supabase adapter, seeding
  data/                     cached public readers, admin readers, mutations
  auth/  server/  og/  client/  seed/
supabase/schema.sql         tables, privileges, RLS, storage bucket (run first)
supabase/seed.sql           optional demo content (generated by npm run db:seed-sql)
scripts/                    seed.sql generator, /priya-pori builder, voice report
proxy.ts                    first gate for /admin and /api/admin
```

## Good to know

- **Caching.** Public pages are cached and tagged; every admin save
  invalidates the affected page, so edits appear on the next request or two.
- **Share cards.** Bengali text on the WhatsApp preview image is shaped with
  HarfBuzz (`harfbuzzjs`) and rasterised with `sharp`. `next.config.ts` keeps
  `harfbuzzjs` external and ships `assets/fonts/` with the `/og` route — leave
  both in place. Bump `RENDERER_VERSION` in `lib/og` when the card design
  changes.
- **Unknown links** show the branded not-found page with a `noindex` tag, but
  the HTTP status is 200 because the page streams.
- **Voiceovers.** `/api/upload` also takes MP3, M4A and WAV (up to 4 MB). The
  bytes are sniffed, not the file name, and audio is stored unchanged.
  `/uploads/...` answers HTTP byte ranges, which iOS Safari needs for audio.
  A Supabase project created before voiceovers existed must re-run
  `supabase/schema.sql` once so the bucket accepts audio types. Subtitle cues
  of 3–7 seconds give the most precise highlighting. The slugs `audio` and
  `invitations` are reserved.
- **Client invitations are `noindex`.** Only the showcase pages are indexable.
- **Rate limits** for login and guest wishes are kept in memory per server
  instance, so on serverless hosting they are best-effort.
- **Deleted photos** are removed from Supabase Storage, but a copy can stay
  in CDN and image-optimizer caches at its old (random, unlisted) URL for a
  while.
- **Supabase mode** has been tested against a mock API and a PostgreSQL test
  suite, not against a live Supabase project. Check the first deployment:
  create an invitation, upload a photo, and leave a wish.
# priyo_chithi
