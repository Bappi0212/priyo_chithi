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
wish letter adds a polaroid gallery and a candle-blowing surprise note.

## Environment variables

Copy `.env.example` to `.env.local`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin, e.g. `https://priyochithi.com`. Needed **at build time** so canonical URLs and share-card images are absolute. On Vercel the production domain is used when this is unset. |
| `ADMIN_PASSWORD` | Admin password. Required in production. |
| `SESSION_SECRET` | Optional key for signing the session cookie. Defaults to a key derived from the password. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL, e.g. `https://<project-ref>.supabase.co`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key (`sb_secret_…`) or the legacy service-role key. Server-only secret. The publishable/anon key is not needed. |

Setting both Supabase variables switches storage from the local JSON file to
Supabase automatically.

## Going live: Supabase + Vercel

1. **Create the database.** In a new Supabase project open the SQL editor,
   paste `supabase/schema.sql` and run it. It creates the tables, indexes,
   row-level-security policies and the public `invitations` storage bucket.
2. **Set the environment.** In Vercel, import the repository and add
   `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`
   and `NEXT_PUBLIC_SITE_URL` (your domain).
3. **Deploy.** The first request seeds the three showcase pages. Sign in at
   `/admin/login`, then set your WhatsApp number and prices in
   `/admin/settings`.

Local mode cannot persist on serverless hosting (the filesystem is read-only),
so a deployment without the Supabase variables is read-only.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (prerenders the landing page and the three showcase pages) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Project layout

```
app/
  page.tsx                  landing page
  [slug]/                   public invitation route + share metadata
  admin/                    login, dashboard, wishes, settings, studio, preview
  api/                      admin API, upload, guest wishes, calendar files
  og/[slug]/[version]/      share-card images (JPEG)
  uploads/[...path]/        serves images uploaded after a build (local mode)
components/
  invitation/               envelope, audio, sections, the three templates
  admin/                    admin panel and studio
  landing/  ui/  ornaments/  brand/  art/  icons/
lib/
  types.ts  themes.ts  bn.ts  invitation.ts  validation.ts
  storage/                  local JSON adapter, Supabase adapter, seeding
  data/                     cached public readers, admin readers, mutations
  auth/  server/  og/  client/  seed/
supabase/schema.sql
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
- **Client invitations are `noindex`.** Only the showcase pages are indexable.
- **Rate limits** for login and guest wishes are kept in memory per server
  instance, so on serverless hosting they are best-effort.
- **Supabase mode** has been tested against a mock API and a PostgreSQL test
  suite, not against a live Supabase project. Check the first deployment:
  create an invitation, upload a photo, and leave a wish.
# priyo_chithi
