import "server-only";

import {
  createClient,
  type PostgrestError,
  type SupabaseClient,
} from "@supabase/supabase-js";

import { DEFAULT_SETTINGS, UPLOAD } from "../constants";
import { normalizeInvitation, normalizeWish } from "../invitation";
import type {
  GuestWish,
  Invitation,
  SiteSettings,
  WishStats,
} from "../types";
import {
  MISSING_INVITATION_MESSAGE,
  applySettingsPatch,
  buildImagePath,
  buildInvitation,
  buildWish,
  getSeedInvitations,
  getSeedWishes,
  mergeInvitation,
  normalizeSettings,
} from "./seed";
import {
  EMPTY_WISH_STATS,
  SlugTakenError,
  StorageUnavailableError,
  hasUploadExtension,
  type Repository,
  type StoredImage,
  type UploadInput,
} from "./types";

/**
 * Supabase adapter: Postgres tables + the public `invitations` Storage bucket,
 * reached from the server with the service-role key only (see supabase/schema.sql).
 */

/** PostgREST returns at most 1000 rows per request; larger lists are paged. */
const PAGE_SIZE = 1000;
/** After a failed seeding attempt, wait this long before trying again. */
const SEED_RETRY_MS = 60_000;

const SCHEMA_MESSAGE =
  "The Supabase tables or storage bucket are missing or out of date. Open the Supabase SQL editor, " +
  "run supabase/schema.sql, then try again (if you just ran it, give the schema cache a few seconds to refresh).";
const KEY_MESSAGE =
  "Supabase rejected the server credentials. Check that SUPABASE_SERVICE_ROLE_KEY is a secret key " +
  "(sb_secret_…) or the legacy service_role key — not the publishable/anon key — and that it belongs " +
  "to the project in NEXT_PUBLIC_SUPABASE_URL.";
const EXPOSED_SCHEMA_MESSAGE =
  "The Supabase Data API does not expose the public schema. In the Supabase dashboard open " +
  "Project Settings → Data API, make sure the Data API is enabled and \"public\" is listed under Exposed schemas.";
const BUCKET_LIMIT_MESSAGE =
  `Supabase Storage refused this file because of the '${UPLOAD.bucket}' bucket's size or file-type limits. ` +
  "Re-run supabase/schema.sql to reset the bucket settings, then upload again.";
const NETWORK_MESSAGE =
  "Could not reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL, that the project is not paused, and the server's network connection.";

/* ------------------------------------------------------------------ *
 * Client
 * ------------------------------------------------------------------ */

/** Database reads must never come from Next's fetch cache. */
const noStoreFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });

/**
 * The project's base URL. The dashboard also shows endpoint URLs such as
 * `https://<ref>.supabase.co/rest/v1/`; supabase-js appends those paths
 * itself, so a pasted endpoint suffix would otherwise become `/rest/v1/rest/v1`.
 */
function projectBaseUrl(raw: string): string {
  return raw
    .replace(/\/+$/, "")
    .replace(/\/(?:rest|auth|storage|realtime|functions)\/v1$/i, "");
}

/** The `role` claim of a legacy JWT API key (`eyJ…`), or `null` for anything else. */
function legacyJwtRole(key: string): string | null {
  if (!key.startsWith("eyJ")) return null;
  try {
    const payload: unknown = JSON.parse(
      Buffer.from(key.split(".")[1] ?? "", "base64url").toString("utf8"),
    );
    const role = (payload as { role?: unknown } | null)?.role;
    return typeof role === "string" ? role : null;
  } catch {
    return null;
  }
}

function createAdminClient(): SupabaseClient {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !key) {
    throw new StorageUnavailableError(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  if (key.startsWith("sb_publishable_") || legacyJwtRole(key) === "anon") {
    throw new StorageUnavailableError(
      "SUPABASE_SERVICE_ROLE_KEY holds the publishable/anon key. Use a secret key (sb_secret_…) or the " +
        "legacy service_role key from Project Settings → API Keys.",
    );
  }
  const url = projectBaseUrl(rawUrl);
  try {
    new URL(url);
  } catch {
    throw new StorageUnavailableError(
      "NEXT_PUBLIC_SUPABASE_URL is not a valid URL (expected https://<project>.supabase.co).",
    );
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: noStoreFetch },
  });
}

/* ------------------------------------------------------------------ *
 * Errors
 * ------------------------------------------------------------------ */

interface ErrorLike {
  message: string;
  code?: string;
  status?: number;
}

const NETWORK_PATTERN =
  /fetch failed|failed to fetch|ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|network|getaddrinfo|socket hang up/i;
const SCHEMA_CODES = new Set([
  "42P01", // undefined_table
  "42703", // undefined_column
  "42883", // undefined_function
  "PGRST200", // relationship not found in schema cache
  "PGRST202", // function not found in schema cache
  "PGRST204", // column not found in schema cache
  "PGRST205", // table not found in schema cache
]);

/** Turn a Supabase failure into an error that is safe to show an admin. Never includes secrets. */
function mapError(error: ErrorLike, cause: unknown): Error {
  const code = error.code ?? "";
  const status = error.status ?? 0;
  const message = error.message ?? "";

  if (SCHEMA_CODES.has(code) || /bucket not found/i.test(message)) {
    return new StorageUnavailableError(SCHEMA_MESSAGE, { cause });
  }
  if (code === "PGRST106") {
    return new StorageUnavailableError(EXPOSED_SCHEMA_MESSAGE, { cause });
  }
  if (
    status === 401 ||
    code === "PGRST301" ||
    code === "PGRST300" ||
    code === "42501" ||
    /invalid api key|invalid jwt|jwt expired|signature verification/i.test(message)
  ) {
    return new StorageUnavailableError(KEY_MESSAGE, { cause });
  }
  if (NETWORK_PATTERN.test(message) || (status === 0 && !code)) {
    return new StorageUnavailableError(NETWORK_MESSAGE, { cause });
  }
  if (status >= 500 || (status === 404 && !code)) {
    return new StorageUnavailableError(
      `Supabase answered with an unexpected HTTP ${status} response. Check the project URL and that the project is running.`,
      { cause },
    );
  }
  return new Error(`Supabase request failed: ${message}`, { cause });
}

function mapPostgrestError(error: PostgrestError, status: number): Error {
  return mapError(
    { message: error.message, code: error.code, status },
    error,
  );
}

function mapThrown(error: unknown): Error {
  if (error instanceof StorageUnavailableError) return error;
  const message = error instanceof Error ? error.message : String(error);
  return mapError({ message }, error);
}

function isUniqueSlugViolation(error: Error): boolean {
  const cause = error.cause as Partial<PostgrestError> | undefined;
  return (
    cause?.code === "23505" &&
    /slug/i.test(`${cause.message ?? ""} ${cause.details ?? ""}`)
  );
}

function isForeignKeyViolation(error: Error): boolean {
  return (error.cause as Partial<PostgrestError> | undefined)?.code === "23503";
}

interface QueryResult {
  data: unknown;
  error: PostgrestError | null;
  status: number;
}

/** Await a query and return its data, mapping every failure. */
async function unwrap(query: PromiseLike<QueryResult>): Promise<unknown> {
  let result: QueryResult;
  try {
    result = await query;
  } catch (error) {
    throw mapThrown(error);
  }
  if (result.error) throw mapPostgrestError(result.error, result.status);
  return result.data;
}

function asRows(data: unknown): unknown[] {
  return Array.isArray(data) ? data : [];
}

/* ------------------------------------------------------------------ *
 * Row mapping
 * ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Postgres returns `2026-01-01T00:00:00+00:00`; the app speaks ISO `…Z`. */
function toIso(value: unknown): string {
  if (typeof value !== "string") return "";
  const time = Date.parse(value);
  return Number.isNaN(time) ? "" : new Date(time).toISOString();
}

function rowToInvitation(row: unknown): Invitation | null {
  if (!isRecord(row)) return null;
  return normalizeInvitation({
    ...row,
    expires_at: toIso(row.expires_at),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  });
}

function rowToWish(row: unknown): GuestWish | null {
  if (!isRecord(row)) return null;
  return normalizeWish({ ...row, created_at: toIso(row.created_at) });
}

function invitationRows(rows: unknown[]): Invitation[] {
  return rows
    .map(rowToInvitation)
    .filter((item): item is Invitation => item !== null);
}

function wishRows(rows: unknown[]): GuestWish[] {
  return rows.map(rowToWish).filter((item): item is GuestWish => item !== null);
}

function invitationToRow(invitation: Invitation) {
  return {
    id: invitation.id,
    slug: invitation.slug,
    type: invitation.type,
    theme: invitation.theme,
    title: invitation.title,
    is_active: invitation.is_active,
    expires_at: invitation.expires_at,
    is_demo: invitation.is_demo,
    admin_note: invitation.admin_note,
    content: invitation.content,
    created_at: invitation.created_at,
    updated_at: invitation.updated_at,
  };
}

function wishToRow(wish: GuestWish) {
  return {
    id: wish.id,
    invitation_id: wish.invitation_id,
    name: wish.name,
    attending: wish.attending,
    guest_count: wish.guest_count,
    message: wish.message,
    created_at: wish.created_at,
  };
}

function settingsToRow(settings: SiteSettings) {
  return {
    id: 1,
    whatsapp_number: settings.whatsapp_number,
    facebook_url: settings.facebook_url,
    domain: settings.domain,
    prices: settings.prices,
    updated_at: settings.updated_at,
  };
}

function rowToSettings(row: unknown): SiteSettings {
  if (!isRecord(row)) return normalizeSettings(DEFAULT_SETTINGS);
  return normalizeSettings({
    ...row,
    updated_at: toIso(row.updated_at) || DEFAULT_SETTINGS.updated_at,
  });
}

function count(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/* ------------------------------------------------------------------ *
 * Repository
 * ------------------------------------------------------------------ */

export function createSupabaseRepository(): Repository {
  let cachedClient: SupabaseClient | null = null;
  const client = (): SupabaseClient => (cachedClient ??= createAdminClient());

  /* ---- One-time demo seeding (per server process) ---- */

  let seeded = false;
  let seeding: Promise<void> | null = null;
  let seedFailedAt = 0;

  async function seedDemoContent(): Promise<void> {
    const db = client();
    const row = await unwrap(
      db.from("site_settings").select("seeded_at").eq("id", 1).maybeSingle(),
    );
    if (isRecord(row) && row.seeded_at) return;

    const invitations = getSeedInvitations();
    await unwrap(
      db
        .from("invitations")
        .upsert(invitations.map(invitationToRow), {
          onConflict: "slug",
          ignoreDuplicates: true,
        }),
    );

    // A demo slug that was already taken by another row keeps its own id, so
    // only wishes whose invitation actually exists can be inserted.
    const present = new Set(
      asRows(
        await unwrap(
          db
            .from("invitations")
            .select("id")
            .in("id", invitations.map((item) => item.id)),
        ),
      )
        .filter(isRecord)
        .map((item) => String(item.id)),
    );
    const wishes = getSeedWishes(present);
    if (wishes.length > 0) {
      await unwrap(
        db.from("guest_wishes").upsert(wishes.map(wishToRow), {
          onConflict: "id",
          ignoreDuplicates: true,
        }),
      );
    }

    // Create the settings row if missing without touching an existing one,
    // then stamp it as seeded.
    await unwrap(
      db
        .from("site_settings")
        .upsert(settingsToRow(normalizeSettings(DEFAULT_SETTINGS)), {
          onConflict: "id",
          ignoreDuplicates: true,
        }),
    );
    await unwrap(
      db
        .from("site_settings")
        .update({ seeded_at: new Date().toISOString() })
        .eq("id", 1)
        .is("seeded_at", null),
    );
  }

  /** Never rejects: a seeding failure is logged and normal reads continue. */
  function ensureSeeded(): Promise<void> {
    if (seeded) return Promise.resolve();
    if (seeding) return seeding;
    if (seedFailedAt && Date.now() - seedFailedAt < SEED_RETRY_MS) {
      return Promise.resolve();
    }
    seeding = seedDemoContent()
      .then(() => {
        seeded = true;
        seedFailedAt = 0;
      })
      .catch((error: unknown) => {
        seedFailedAt = Date.now();
        console.error(
          "[storage:supabase] Seeding the demo invitations failed:",
          error instanceof Error ? error.message : error,
        );
      })
      .finally(() => {
        seeding = null;
      });
    return seeding;
  }

  async function fetchAll(
    page: (from: number, to: number) => PromiseLike<QueryResult>,
  ): Promise<unknown[]> {
    const rows: unknown[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const chunk = asRows(await unwrap(page(from, from + PAGE_SIZE - 1)));
      rows.push(...chunk);
      if (chunk.length < PAGE_SIZE) return rows;
    }
  }

  async function fetchSettings(): Promise<SiteSettings> {
    const row = await unwrap(
      client().from("site_settings").select("*").eq("id", 1).maybeSingle(),
    );
    return rowToSettings(row);
  }

  async function uploadFile(input: UploadInput): Promise<StoredImage> {
    const objectPath = buildImagePath(input.extension, new Date());
    const bucket = client().storage.from(UPLOAD.bucket);
    let failure: Error | null = null;
    try {
      const { error } = await bucket.upload(objectPath, input.bytes, {
        contentType: input.contentType,
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) {
        // Storage reports some refusals as HTTP 400 with the real code in `statusCode`.
        const codes = [Number(error.status), Number(error.statusCode)];
        if (
          codes.includes(413) ||
          codes.includes(415) ||
          /payload too large|exceeded the maximum allowed size|mime type .* not supported/i.test(error.message)
        ) {
          failure = new StorageUnavailableError(BUCKET_LIMIT_MESSAGE, { cause: error });
        } else if (/row-level security/i.test(error.message)) {
          // Only a non-secret key is subject to storage RLS.
          failure = new StorageUnavailableError(KEY_MESSAGE, { cause: error });
        } else {
          failure = mapError(
            {
              message: error.message,
              status: error.status,
              code: error.statusCode,
            },
            error,
          );
        }
      }
    } catch (error) {
      failure = mapThrown(error);
    }
    if (failure) throw failure;
    const { data } = bucket.getPublicUrl(objectPath);
    return { url: data.publicUrl, path: objectPath };
  }

  return {
    mode: "supabase",

    async listInvitations() {
      await ensureSeeded();
      const rows = await fetchAll((from, to) =>
        client()
          .from("invitations")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(from, to),
      );
      return invitationRows(rows);
    },

    async getInvitationById(id) {
      await ensureSeeded();
      const row = await unwrap(
        client().from("invitations").select("*").eq("id", id).maybeSingle(),
      );
      return rowToInvitation(row);
    },

    async getInvitationBySlug(slug) {
      await ensureSeeded();
      const row = await unwrap(
        client()
          .from("invitations")
          .select("*")
          .eq("slug", slug.trim().toLowerCase())
          .maybeSingle(),
      );
      return rowToInvitation(row);
    },

    async isSlugTaken(slug, exceptId) {
      await ensureSeeded();
      let query = client()
        .from("invitations")
        .select("id")
        .eq("slug", slug.trim().toLowerCase());
      if (exceptId) query = query.neq("id", exceptId);
      return asRows(await unwrap(query.limit(1))).length > 0;
    },

    async createInvitation(input) {
      await ensureSeeded();
      const invitation = buildInvitation(
        { ...input, slug: input.slug.trim().toLowerCase() },
        new Date().toISOString(),
      );
      try {
        const row = await unwrap(
          client()
            .from("invitations")
            .insert(invitationToRow(invitation))
            .select("*")
            .single(),
        );
        return rowToInvitation(row) ?? invitation;
      } catch (error) {
        if (error instanceof Error && isUniqueSlugViolation(error)) {
          throw new SlugTakenError(input.slug);
        }
        throw error;
      }
    },

    async updateInvitation(id, patch) {
      await ensureSeeded();
      const db = client();
      const now = new Date().toISOString();
      const normalizedPatch =
        patch.slug === undefined
          ? patch
          : { ...patch, slug: patch.slug.trim().toLowerCase() };

      const existing = rowToInvitation(
        await unwrap(db.from("invitations").select("*").eq("id", id).maybeSingle()),
      );
      if (!existing) return null;

      // Merge exactly like the local adapter, then write only the columns the
      // patch touched; type and theme are always written because they are
      // validated together.
      const merged = mergeInvitation(existing, normalizedPatch, now);
      const columns = invitationToRow(merged);
      const changed: Partial<typeof columns> = {
        updated_at: columns.updated_at,
        type: columns.type,
        theme: columns.theme,
      };
      if (normalizedPatch.slug !== undefined) changed.slug = columns.slug;
      if (normalizedPatch.title !== undefined) changed.title = columns.title;
      if (normalizedPatch.is_active !== undefined) {
        changed.is_active = columns.is_active;
      }
      if (normalizedPatch.expires_at !== undefined) {
        changed.expires_at = columns.expires_at;
      }
      if (normalizedPatch.admin_note !== undefined) {
        changed.admin_note = columns.admin_note;
      }
      if (normalizedPatch.content !== undefined) {
        changed.content = columns.content;
      }

      try {
        const row = await unwrap(
          db
            .from("invitations")
            .update(changed)
            .eq("id", id)
            .select("*")
            .maybeSingle(),
        );
        return rowToInvitation(row);
      } catch (error) {
        if (
          normalizedPatch.slug !== undefined &&
          error instanceof Error &&
          isUniqueSlugViolation(error)
        ) {
          throw new SlugTakenError(normalizedPatch.slug);
        }
        throw error;
      }
    },

    async deleteInvitation(id) {
      await ensureSeeded();
      // guest_wishes are removed by ON DELETE CASCADE.
      const row = await unwrap(
        client()
          .from("invitations")
          .delete()
          .eq("id", id)
          .select("*")
          .maybeSingle(),
      );
      return rowToInvitation(row);
    },

    async listWishes(invitationId, options) {
      await ensureSeeded();
      const limit = options?.limit;
      const query = () =>
        client()
          .from("guest_wishes")
          .select("*")
          .eq("invitation_id", invitationId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false });
      if (typeof limit === "number" && Number.isFinite(limit) && limit >= 0) {
        const capped = Math.floor(limit);
        if (capped === 0) return [];
        return wishRows(asRows(await unwrap(query().limit(capped))));
      }
      return wishRows(await fetchAll((from, to) => query().range(from, to)));
    },

    async getWishStats() {
      await ensureSeeded();
      const rows = await fetchAll((from, to) =>
        client()
          .from("invitation_wish_stats")
          .select("*")
          .order("invitation_id", { ascending: true })
          .range(from, to),
      );
      const stats: Record<string, WishStats> = {};
      for (const row of rows) {
        if (!isRecord(row) || typeof row.invitation_id !== "string") continue;
        stats[row.invitation_id] = {
          ...EMPTY_WISH_STATS,
          total: count(row.total),
          attending_yes: count(row.attending_yes),
          attending_no: count(row.attending_no),
          guests: count(row.guests),
        };
      }
      return stats;
    },

    async createWish(input) {
      await ensureSeeded();
      const wish = buildWish(input, new Date().toISOString());
      try {
        const row = await unwrap(
          client()
            .from("guest_wishes")
            .insert(wishToRow(wish))
            .select("*")
            .single(),
        );
        return rowToWish(row) ?? wish;
      } catch (error) {
        if (error instanceof Error && isForeignKeyViolation(error)) {
          throw new Error(MISSING_INVITATION_MESSAGE, { cause: error });
        }
        throw error;
      }
    },

    async deleteWish(id) {
      await ensureSeeded();
      const row = await unwrap(
        client()
          .from("guest_wishes")
          .delete()
          .eq("id", id)
          .select("*")
          .maybeSingle(),
      );
      return rowToWish(row);
    },

    async getSettings() {
      await ensureSeeded();
      return fetchSettings();
    },

    async updateSettings(patch) {
      await ensureSeeded();
      const next = applySettingsPatch(
        await fetchSettings(),
        patch,
        new Date().toISOString(),
      );
      // Upsert only writes the listed columns, so `seeded_at` is preserved.
      const row = await unwrap(
        client()
          .from("site_settings")
          .upsert(settingsToRow(next), { onConflict: "id" })
          .select("*")
          .single(),
      );
      return rowToSettings(row);
    },

    uploadFile,
    uploadImage: uploadFile,

    async deleteImages(urls) {
      const bucket = client().storage.from(UPLOAD.bucket);
      // Public URLs are `<prefix><object path>`; anything else is not ours.
      const prefix = bucket.getPublicUrl("").data.publicUrl.replace(/\/*$/, "/");
      const paths = urls
        .filter((url) => url.startsWith(prefix))
        .map((url) => url.slice(prefix.length).split(/[?#]/)[0])
        .filter((objectPath) => objectPath && hasUploadExtension(objectPath));
      if (paths.length === 0) return;
      try {
        const { error } = await bucket.remove(paths);
        if (error) console.warn("[storage] could not remove files:", error.message);
      } catch (error) {
        console.warn("[storage] could not remove files:", error);
      }
    },
  };
}
