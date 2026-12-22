/**
 * Generates supabase/seed.sql from the app's own demo data.
 *
 *   npm run db:seed-sql
 *
 * The SQL is built from exactly what the Supabase adapter's auto-seeder writes
 * (lib/storage/supabase.ts -> seedDemoContent): getSeedInvitations(),
 * getSeedWishes() and normalizeSettings(DEFAULT_SETTINGS), with the same column
 * lists as invitationToRow / wishToRow / settingsToRow. The output is
 * deterministic: the same input always yields identical bytes.
 *
 * The TypeScript sources are loaded straight from lib/ with Node's built-in
 * type stripping. Two resolution hooks bridge what Node does not do by itself:
 * extensionless relative imports (and "@/...") resolve to .ts files, and the
 * "server-only" marker package (which throws outside Next's react-server
 * build) becomes an empty module.
 */
import { existsSync, statSync, writeFileSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Built-in TypeScript support and module hooks: Node 22.18+ or 24+. Fail with
// a clear message instead of a loader stack trace on older versions.
if (typeof nodeModule.registerHooks !== "function" || !process.features?.typescript) {
  console.error(
    `db:seed-sql failed: it needs Node 22.18+ or 24+ (built-in TypeScript support); this is Node ${process.versions.node}.`,
  );
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outFile = path.join(root, "supabase", "seed.sql");

/* ------------------------------------------------------------------ *
 * Module loading
 * ------------------------------------------------------------------ */

function resolveTypeScript(base) {
  const candidates = [`${base}.ts`, path.join(base, "index.ts")];
  return candidates.find((file) => existsSync(file) && statSync(file).isFile());
}

nodeModule.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,", format: "module", shortCircuit: true };
    }

    const isRelative = specifier.startsWith("./") || specifier.startsWith("../");
    const isAlias = specifier.startsWith("@/");
    if ((isRelative || isAlias) && !path.extname(specifier)) {
      let base;
      if (isAlias) {
        base = path.join(root, specifier.slice(2));
      } else if (context.parentURL?.startsWith("file:")) {
        base = path.resolve(
          path.dirname(fileURLToPath(context.parentURL)),
          specifier,
        );
      }
      const file = base && resolveTypeScript(base);
      if (file) {
        return { url: pathToFileURL(file).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  // The repo is a typeless package, so tell Node up front that the sources are
  // ES modules instead of letting it detect (and warn about) the syntax.
  load(url, context, nextLoad) {
    if (url.startsWith("file:") && url.endsWith(".ts")) {
      return nextLoad(url, { ...context, format: "module-typescript" });
    }
    return nextLoad(url, context);
  },
});

/* ------------------------------------------------------------------ *
 * SQL literal helpers (standard_conforming_strings = on)
 * ------------------------------------------------------------------ */

function fail(message) {
  throw new Error(message);
}

/** 'text' with every single quote doubled; backslashes and $ stay literal. */
function quote(value, what) {
  if (typeof value !== "string") fail(`${what} must be a string.`);
  if (value.includes("\0")) fail(`${what} contains a NUL character.`);
  // A bare CR inside the literal could be rewritten by editors or git, so it
  // is spelled out; LF and everything else is stored as written.
  return value
    .split("\r")
    .map((part) => `'${part.replaceAll("'", "''")}'`)
    .join(" || chr(13) || ");
}

const text = (value, what) => `${quote(value, what)}::text`;

function bool(value, what) {
  if (typeof value !== "boolean") fail(`${what} must be a boolean.`);
  return value ? "true" : "false";
}

function int(value, what) {
  if (!Number.isInteger(value)) fail(`${what} must be an integer.`);
  return `${value}::integer`;
}

function timestamp(value, what) {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    fail(`${what} must be an ISO-8601 timestamp.`);
  }
  return `${quote(value, what)}::timestamptz`;
}

function nullableTimestamp(value, what) {
  return value === null ? "null::timestamptz" : timestamp(value, what);
}

function jsonb(value, what) {
  const json = JSON.stringify(value);
  if (json === undefined) fail(`${what} is not JSON-serialisable.`);
  return `${quote(json, what)}::jsonb`;
}

/* ------------------------------------------------------------------ *
 * Build
 * ------------------------------------------------------------------ */

async function main() {
  const { getSeedInvitations, getSeedWishes, normalizeSettings } = await import(
    pathToFileURL(path.join(root, "lib", "storage", "seed.ts")).href
  );
  const { DEFAULT_SETTINGS, DEMO_SLUGS } = await import(
    pathToFileURL(path.join(root, "lib", "constants.ts")).href
  );

  const invitations = getSeedInvitations();
  const expectedSlugs = Object.values(DEMO_SLUGS);
  const slugs = invitations.map((item) => item.slug);
  if (
    invitations.length !== expectedSlugs.length ||
    expectedSlugs.some((slug) => !slugs.includes(slug))
  ) {
    fail(
      `Expected the demo invitations ${expectedSlugs.join(", ")} but got: ${slugs.join(", ") || "none"}.`,
    );
  }
  if (new Set(invitations.map((item) => item.id)).size !== invitations.length) {
    fail("Demo invitation ids are not unique.");
  }

  const ids = new Set(invitations.map((item) => item.id));
  const wishes = getSeedWishes(ids);
  if (wishes.length === 0) fail("No demo wishes were produced.");
  if (new Set(wishes.map((item) => item.id)).size !== wishes.length) {
    fail("Demo wish ids are not unique.");
  }

  const settings = normalizeSettings(DEFAULT_SETTINGS);

  const invitationRows = invitations.map((item) => {
    const at = `invitation "${item.slug}"`;
    return `  (${[
      text(item.id, `${at} id`),
      text(item.slug, `${at} slug`),
      text(item.type, `${at} type`),
      text(item.theme, `${at} theme`),
      text(item.title, `${at} title`),
      bool(item.is_active, `${at} is_active`),
      nullableTimestamp(item.expires_at, `${at} expires_at`),
      bool(item.is_demo, `${at} is_demo`),
      text(item.admin_note, `${at} admin_note`),
      jsonb(item.content, `${at} content`),
      timestamp(item.created_at, `${at} created_at`),
      timestamp(item.updated_at, `${at} updated_at`),
    ].join(", ")})`;
  });

  const wishRows = wishes.map((item) => {
    const at = `wish "${item.id}"`;
    return `  (${[
      text(item.id, `${at} id`),
      text(item.invitation_id, `${at} invitation_id`),
      text(item.name, `${at} name`),
      text(item.attending, `${at} attending`),
      int(item.guest_count, `${at} guest_count`),
      text(item.message, `${at} message`),
      timestamp(item.created_at, `${at} created_at`),
    ].join(", ")})`;
  });

  const settingsRow = `  (${[
    "1::integer",
    text(settings.whatsapp_number, "settings whatsapp_number"),
    text(settings.facebook_url, "settings facebook_url"),
    text(settings.domain, "settings domain"),
    jsonb(settings.prices, "settings prices"),
    timestamp(settings.updated_at, "settings updated_at"),
  ].join(", ")})`;

  const sql = `-- =============================================================================
-- Priyo Chithi - demo content for Supabase (OPTIONAL)
--
-- Run this in the Supabase SQL editor AFTER supabase/schema.sql. It adds:
--   * the ${invitations.length} showcase invitations (${slugs.join(", ")}),
--   * ${wishes.length} sample guest wishes for them,
--   * the default site settings row.
--
-- Optional: the app inserts exactly this content by itself on its first request
-- after schema.sql has been applied. Run this file when you want the demos
-- available immediately, or to bring back demo pages you deleted.
--
-- Safe to re-run: every insert is skipped when the row already exists, so
-- nothing you edited is overwritten and no error is raised. Wishes are only
-- added for invitations that exist, so a slug already used by one of your own
-- pages (under a different id) simply skips that demo and its wishes.
--
-- GENERATED by "npm run db:seed-sql" from lib/seed/demo-content.ts through the
-- app's own normalisers. Do not edit by hand; change the TypeScript and
-- regenerate.
-- =============================================================================

begin;

-- 1. Demo invitations. A bare "on conflict do nothing" skips a clash on either
--    the primary key (id) or the unique slug.
insert into public.invitations
  (id, slug, type, theme, title, is_active, expires_at, is_demo, admin_note, content, created_at, updated_at)
values
${invitationRows.join(",\n")}
on conflict do nothing;

-- 2. Sample wishes, only for invitations that exist (join), so a skipped demo
--    can never cause a foreign-key error.
insert into public.guest_wishes
  (id, invitation_id, name, attending, guest_count, message, created_at)
select v.id, v.invitation_id, v.name, v.attending, v.guest_count, v.message, v.created_at
from (
  values
${wishRows.join(",\n")}
) as v (id, invitation_id, name, attending, guest_count, message, created_at)
join public.invitations i on i.id = v.invitation_id
on conflict do nothing;

-- 3. Default site settings (single row, id = 1); an existing row is untouched.
insert into public.site_settings
  (id, whatsapp_number, facebook_url, domain, prices, updated_at)
values
${settingsRow}
on conflict (id) do nothing;

-- 4. Mark the demos as seeded (as the app does), so the app does not add demos
--    you delete later. A no-op when it is already marked.
update public.site_settings
set seeded_at = now()
where id = 1 and seeded_at is null;

commit;
`;

  writeFileSync(outFile, sql, "utf8");
  console.log(
    `Wrote ${path.relative(root, outFile)}: ${invitations.length} invitations, ${wishes.length} wishes, 1 settings row (${Buffer.byteLength(sql)} bytes).`,
  );
}

main().catch((error) => {
  console.error(
    `db:seed-sql failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
