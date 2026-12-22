/**
 * Builds, writes and applies the personal /priya-pori birthday-wish page.
 *
 *   npm run page:priya-pori                 write supabase/priya-pori.sql only
 *   npm run page:priya-pori -- --local      ... and upsert into the local JSON DB
 *   npm run page:priya-pori -- --supabase   ... and upsert into Supabase
 *   npm run page:priya-pori -- --apply      ... both
 *
 * Source of truth: scripts/priya-pori/content.json (strings are verbatim from
 * the sender and are never rewritten here) plus the SRT it points at. The
 * content goes through the app's own normaliser and validation schema, and the
 * sender's strings are re-checked byte for byte afterwards. The SQL file is
 * deterministic: the same input always yields identical bytes.
 *
 * TypeScript sources are loaded from lib/ with Node's built-in type stripping
 * (Node 22.18+ or 24+), using the same resolution hooks as
 * scripts/generate-supabase-seed.mjs.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
// Imported statically, i.e. before the hooks below are registered: they only
// exist for the repo's TypeScript and must not see the packages' own modules.
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

if (typeof nodeModule.registerHooks !== "function" || !process.features?.typescript) {
  console.error(
    `page:priya-pori failed: it needs Node 22.18+ or 24+ (built-in TypeScript support); this is Node ${process.versions.node}.`,
  );
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const contentFile = path.join(root, "scripts", "priya-pori", "content.json");
const sqlFile = path.join(root, "supabase", "priya-pori.sql");
const DOLLAR_TAG = "$priya_pori$";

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
        base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      }
      const file = base && resolveTypeScript(base);
      if (file) {
        return { url: pathToFileURL(file).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file:") && url.endsWith(".ts")) {
      return nextLoad(url, { ...context, format: "module-typescript" });
    }
    return nextLoad(url, context);
  },
});

const importTs = (relative) => import(pathToFileURL(path.join(root, relative)).href);

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function fail(message) {
  throw new Error(message);
}

/** 'text' with every single quote doubled (standard_conforming_strings = on). */
function sqlText(value, what) {
  if (typeof value !== "string") fail(`${what} must be a string.`);
  if (value.includes("\0")) fail(`${what} contains a NUL character.`);
  return value
    .split("\r")
    .map((part) => `'${part.replaceAll("'", "''")}'`)
    .join(" || chr(13) || ");
}

function readText(file) {
  return readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

/** Reads content.json and fills in wish.voice_srt from the file it names. */
function loadSource() {
  const source = JSON.parse(readText(contentFile));
  for (const key of ["id", "slug", "type", "theme", "title", "content", "voice_srt_file"]) {
    if (source[key] === undefined) fail(`content.json is missing "${key}".`);
  }
  const srtPath = path.resolve(root, source.voice_srt_file);
  if (path.relative(root, srtPath).startsWith("..")) {
    fail("voice_srt_file must stay inside the project.");
  }
  const srt = readText(srtPath);
  const content = {
    ...source.content,
    wish: { ...source.content.wish, voice_srt: srt },
  };
  return { source, content };
}

function verifyVerbatim(source, input) {
  const sourceWish = source.content.wish;
  const wish = input.content.wish;
  const pairs = [
    ["letter_body", sourceWish.letter_body, wish.letter_body],
    ["surprise_note", sourceWish.surprise_note, wish.surprise_note],
    ["surprise_lead", sourceWish.surprise_lead, wish.surprise_lead],
    ["letter_title", sourceWish.letter_title, wish.letter_title],
    ["recipient_name_bn", sourceWish.recipient_name_bn, wish.recipient_name_bn],
    ["recipient_full_name", sourceWish.recipient_full_name, wish.recipient_full_name],
    ["title", source.title, input.title],
  ];
  const gallery = source.content.gallery ?? [];
  if (input.content.gallery.length !== gallery.length) {
    fail(`gallery has ${input.content.gallery.length} items, expected ${gallery.length}.`);
  }
  gallery.forEach((item, index) => {
    pairs.push([`gallery[${index}].caption`, item.caption, input.content.gallery[index].caption]);
  });
  const changed = pairs.filter(([, expected, actual]) => expected !== actual);
  if (changed.length > 0) {
    fail(
      `Validation altered the sender's text in: ${changed.map(([name]) => name).join(", ")}.`,
    );
  }
}

function buildSql(id, input) {
  const json = JSON.stringify(input.content);
  if (json.includes(DOLLAR_TAG)) fail(`The content contains the dollar-quote tag ${DOLLAR_TAG}.`);
  if (json.includes("\0")) fail("The content contains a NUL character.");
  return `-- =============================================================================
-- Priyo Chithi - the personal page /${input.slug} (a birthday letter with voiceover)
--
-- Run this in the Supabase SQL editor AFTER supabase/schema.sql.
--
-- It is safe to re-run. Re-running restores this page's type, theme, title and
-- content (letter, gallery, voiceover and subtitles) and marks it as not a
-- demo, but keeps is_active, expires_at and admin_note exactly as they are, so
-- pausing the link or setting an expiry in the admin studio survives it. The
-- updated_at column is maintained by the trigger from schema.sql.
--
-- The page is stored in the database like any client page: it is not a showcase
-- demo, so it stays off the landing page and the sitemap, and it is noindex.
-- Its images live in public/invitations/${input.slug}/ and its voiceover in
-- public/audio/${input.slug}/ (they ship with the app).
--
-- GENERATED by "npm run page:priya-pori" from scripts/priya-pori/content.json
-- through the app's own normaliser and validation. Do not edit by hand; change
-- the JSON and regenerate.
-- =============================================================================

insert into public.invitations
  (id, slug, type, theme, title, is_active, expires_at, is_demo, admin_note, content)
values (
  ${sqlText(id, "id")},
  ${sqlText(input.slug, "slug")},
  ${sqlText(input.type, "type")},
  ${sqlText(input.theme, "theme")},
  ${sqlText(input.title, "title")},
  ${input.is_active ? "true" : "false"},
  ${input.expires_at === null ? "null" : `${sqlText(input.expires_at, "expires_at")}::timestamptz`},
  false,
  ${sqlText(input.admin_note, "admin_note")},
  ${DOLLAR_TAG}${json}${DOLLAR_TAG}::jsonb
)
on conflict (slug) do update set
  type = excluded.type,
  theme = excluded.theme,
  title = excluded.title,
  is_demo = false,
  content = excluded.content;
`;
}

/* ------------------------------------------------------------------ *
 * Apply
 * ------------------------------------------------------------------ */

async function applyLocal(id, input) {
  const { createLocalRepository } = await importTs("lib/storage/local.ts");
  const repo = createLocalRepository();
  const existing = await repo.getInvitationBySlug(input.slug);
  if (existing) {
    const updated = await repo.updateInvitation(existing.id, {
      type: input.type,
      theme: input.theme,
      title: input.title,
      content: input.content,
    });
    if (!updated) fail("local: the invitation vanished while updating.");
    console.log("local: updated");
    return;
  }
  await repo.createInvitation(input);
  console.log("local: inserted");
}

function supabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

async function applySupabase(id, input) {
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const found = await db.from("invitations").select("id").eq("slug", input.slug).maybeSingle();
  if (found.error) fail(`supabase: lookup failed (${found.error.message}).`);

  let verb;
  if (found.data) {
    const result = await db
      .from("invitations")
      .update({
        type: input.type,
        theme: input.theme,
        title: input.title,
        is_demo: false,
        content: input.content,
        updated_at: new Date().toISOString(),
      })
      .eq("id", found.data.id);
    if (result.error) fail(`supabase: update failed (${result.error.message}).`);
    verb = "updated";
  } else {
    const result = await db.from("invitations").insert({
      id,
      slug: input.slug,
      type: input.type,
      theme: input.theme,
      title: input.title,
      is_active: input.is_active,
      expires_at: input.expires_at,
      is_demo: false,
      admin_note: input.admin_note,
      content: input.content,
    });
    if (result.error) fail(`supabase: insert failed (${result.error.message}).`);
    verb = "inserted";
  }

  const check = await db
    .from("invitations")
    .select("slug, type, theme, title, is_demo, content")
    .eq("slug", input.slug)
    .single();
  if (check.error) fail(`supabase: re-select failed (${check.error.message}).`);
  const row = check.data;
  const matches =
    isDeepStrictEqual(row.content, JSON.parse(JSON.stringify(input.content))) &&
    row.type === input.type &&
    row.theme === input.theme &&
    row.title === input.title &&
    row.is_demo === false;
  if (!matches) fail("supabase: the stored row does not match the validated content.");
  console.log(`supabase: ${verb}, content verified`);
}

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

async function main() {
  const args = new Set(process.argv.slice(2));
  const known = new Set(["--local", "--supabase", "--apply"]);
  for (const arg of args) if (!known.has(arg)) fail(`Unknown option ${arg}.`);
  const apply = args.has("--apply");
  const toLocal = apply || args.has("--local");
  const toSupabase = apply || args.has("--supabase");

  nextEnv.loadEnvConfig(root, true, { info() {}, error: console.error });

  const { normalizeContent } = await importTs("lib/invitation.ts");
  const { invitationInputSchema } = await importTs("lib/validation.ts");
  const { DEMO_SLUG_LIST } = await importTs("lib/constants.ts");

  const { source, content } = loadSource();
  if (DEMO_SLUG_LIST.includes(source.slug)) fail(`"${source.slug}" is a demo slug.`);

  const parsed = invitationInputSchema.safeParse({
    slug: source.slug,
    type: source.type,
    theme: source.theme,
    title: source.title,
    is_active: source.is_active,
    expires_at: source.expires_at,
    admin_note: source.admin_note,
    content: normalizeContent(content),
  });
  if (!parsed.success) {
    console.error("page:priya-pori failed: the page content is not valid.");
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    process.exit(1);
  }
  const input = parsed.data;
  verifyVerbatim(source, input);

  const sql = buildSql(source.id, input);
  writeFileSync(sqlFile, sql, "utf8");
  console.log(
    `Wrote ${path.relative(root, sqlFile)} (${Buffer.byteLength(sql)} bytes) for "${input.slug}", id ${source.id}.`,
  );

  if (toLocal) await applyLocal(source.id, input);
  if (toSupabase) {
    if (supabaseConfigured()) {
      await applySupabase(source.id, input);
    } else if (apply) {
      console.log("supabase: skipped (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set).");
    } else {
      fail("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
    }
  }
}

main().catch((error) => {
  console.error(
    `page:priya-pori failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
