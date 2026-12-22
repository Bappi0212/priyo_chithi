import "server-only";

import { randomBytes } from "node:crypto";
import {
  link,
  mkdir,
  readFile,
  rename,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import { DEFAULT_SETTINGS, UPLOAD } from "../constants";
import {
  normalizeInvitation,
  normalizeWish,
} from "../invitation";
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
 * Local adapter: one pretty-printed JSON file plus images under
 * `public/uploads`. Works with zero configuration; on a read-only host it
 * degrades to an in-memory seeded state that cannot be written to.
 */

interface DbFile {
  version: 1;
  meta: { seeded_at: string | null };
  settings: SiteSettings;
  invitations: Invitation[];
  wishes: GuestWish[];
}

interface LocalStore {
  /** Tail of the in-process write queue. */
  queue: Promise<void>;
  /** Last parsed file, keyed by inode + mtime + size. Treated as immutable. */
  cache: { key: string; db: DbFile } | null;
  /** Seeded state used when the file system is read-only. */
  memory: { file: string; db: DbFile } | null;
}

// On globalThis so dev-mode HMR (module re-evaluation) keeps one queue and one cache.
const globalStore = globalThis as typeof globalThis & {
  __priyoChithiLocalStore?: LocalStore;
};

function getStore(): LocalStore {
  globalStore.__priyoChithiLocalStore ??= {
    queue: Promise.resolve(),
    cache: null,
    memory: null,
  };
  return globalStore.__priyoChithiLocalStore;
}

const DB_FILE_NAME = "priyochithi-db.json";

const READ_ONLY_MESSAGE =
  "Local storage cannot save changes on this host because its file system is read-only. " +
  "Configure Supabase (set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, then run supabase/schema.sql) " +
  "to store invitations and images permanently.";

/* ------------------------------------------------------------------ *
 * Paths
 * ------------------------------------------------------------------ */

function dataDir(): string {
  const override = process.env.PRIYOCHITHI_DATA_DIR?.trim();
  return override
    ? path.resolve(/* turbopackIgnore: true */ process.cwd(), override)
    : path.join(/* turbopackIgnore: true */ process.cwd(), "data");
}

function dbFile(): string {
  return path.join(dataDir(), DB_FILE_NAME);
}

/**
 * Folder served at `/uploads` (by `app/uploads/[...path]` for files written
 * after the build). `PRIYOCHITHI_UPLOAD_DIR` exists for tests.
 */
export function getLocalUploadDir(): string {
  const override = process.env.PRIYOCHITHI_UPLOAD_DIR?.trim();
  return override
    ? path.resolve(/* turbopackIgnore: true */ process.cwd(), override)
    : path.join(/* turbopackIgnore: true */ process.cwd(), "public", "uploads");
}

/* ------------------------------------------------------------------ *
 * File-system helpers
 * ------------------------------------------------------------------ */

/** One path segment of an uploaded file URL (`2026/12/<hex>.webp`). */
const UPLOAD_SEGMENT = /^[A-Za-z0-9._-]+$/;

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

/** The file system refuses writes (serverless hosts, read-only mounts, permissions). */
function isReadOnly(error: unknown): boolean {
  const code = errorCode(error);
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

function toStorageError(action: string, error: unknown): StorageUnavailableError {
  if (isReadOnly(error)) {
    return new StorageUnavailableError(READ_ONLY_MESSAGE, { cause: error });
  }
  const detail = error instanceof Error ? error.message : String(error);
  return new StorageUnavailableError(
    `Local storage failed while ${action}: ${detail}`,
    { cause: error },
  );
}

function serialize(db: DbFile): string {
  return `${JSON.stringify(db, null, 2)}\n`;
}

function tempPathFor(file: string): string {
  return `${file}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
}

function statKey(file: string, info: { ino: number; mtimeMs: number; size: number }) {
  return `${file}|${info.ino}|${info.mtimeMs}|${info.size}`;
}

async function removeQuietly(file: string): Promise<void> {
  try {
    await unlink(file);
  } catch {
    // Nothing to clean up.
  }
}

/* ------------------------------------------------------------------ *
 * Parsing & seeding
 * ------------------------------------------------------------------ */

function freshSeed(now: string): DbFile {
  const invitations = getSeedInvitations();
  return {
    version: 1,
    meta: { seeded_at: now },
    settings: normalizeSettings(DEFAULT_SETTINGS),
    invitations,
    wishes: getSeedWishes(new Set(invitations.map((item) => item.id))),
  };
}

/** Add any missing demo rows to a database that was never seeded. */
function withSeed(db: DbFile): DbFile {
  const seed = freshSeed(new Date().toISOString());
  const ids = new Set(db.invitations.map((item) => item.id));
  const slugs = new Set(db.invitations.map((item) => item.slug.toLowerCase()));
  const invitations = [
    ...db.invitations,
    ...seed.invitations.filter(
      (item) => !ids.has(item.id) && !slugs.has(item.slug.toLowerCase()),
    ),
  ];
  const invitationIds = new Set(invitations.map((item) => item.id));
  const wishIds = new Set(db.wishes.map((item) => item.id));
  const wishes = [
    ...db.wishes,
    ...seed.wishes.filter(
      (item) => !wishIds.has(item.id) && invitationIds.has(item.invitation_id),
    ),
  ];
  return { ...db, meta: { seeded_at: seed.meta.seeded_at }, invitations, wishes };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parse + normalise the file. `null` means the file is not a usable database. */
function parseDb(raw: string): DbFile | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    !isRecord(data) ||
    !Array.isArray(data.invitations) ||
    !Array.isArray(data.wishes)
  ) {
    return null;
  }
  const invitations = data.invitations
    .map(normalizeInvitation)
    .filter((item): item is Invitation => item !== null);
  const ids = new Set(invitations.map((item) => item.id));
  const wishes = data.wishes
    .map(normalizeWish)
    .filter((item): item is GuestWish => item !== null && ids.has(item.invitation_id));
  const seededAt =
    isRecord(data.meta) && typeof data.meta.seeded_at === "string" && data.meta.seeded_at
      ? data.meta.seeded_at
      : null;
  return {
    version: 1,
    meta: { seeded_at: seededAt },
    settings: normalizeSettings(data.settings),
    invitations,
    wishes,
  };
}

/** Keep read access alive from memory when the disk cannot be written. */
function enterMemoryMode(file: string, cause: unknown): DbFile {
  const store = getStore();
  if (store.memory?.file !== file) {
    console.warn(
      "[storage:local] The data directory is not writable; serving the demo content from memory. Changes cannot be saved.",
      cause instanceof Error ? cause.message : cause,
    );
    store.memory = { file, db: freshSeed(new Date().toISOString()) };
  }
  return store.memory.db;
}

/**
 * Create the database file with the seed — exactly once, even when several
 * processes race. The content is written to a private temp file first, then
 * hard-linked into place: `link` fails with EEXIST when somebody else already
 * created it, so a late starter can never overwrite data written since.
 *
 * Returns the in-memory seed when the disk is read-only, otherwise `null`
 * (the caller re-reads the file).
 */
async function createSeededFile(file: string): Promise<DbFile | null> {
  const db = freshSeed(new Date().toISOString());
  const tmp = tempPathFor(file);
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, serialize(db), { flag: "wx" });
    try {
      await link(tmp, file);
    } catch (error) {
      if (errorCode(error) === "EEXIST") return null;
      // No hard-link support on this file system: fall back to a rename,
      // unless the file has appeared in the meantime.
      try {
        await stat(file);
        return null;
      } catch {
        await rename(tmp, file);
      }
    }
    return null;
  } catch (error) {
    if (isReadOnly(error)) return enterMemoryMode(file, error);
    throw toStorageError("creating the database file", error);
  } finally {
    await removeQuietly(tmp);
  }
}

/** Move an unreadable database aside so it is never overwritten or lost. */
async function quarantine(file: string, key: string): Promise<DbFile | null> {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const aside = path.join(
    path.dirname(file),
    `priyochithi-db.corrupt-${stamp}.json`,
  );
  try {
    // Another process may already have replaced the bad file: only move the one we read.
    const info = await stat(file);
    if (statKey(file, info) !== key) return null;
    await rename(file, aside);
    console.error(
      `[storage:local] ${DB_FILE_NAME} is not valid JSON. It was moved to ${path.basename(aside)} and a fresh seeded database will be created.`,
    );
  } catch (error) {
    if (errorCode(error) === "ENOENT") return null;
    if (isReadOnly(error)) return enterMemoryMode(file, error);
    throw toStorageError("moving a corrupt database file aside", error);
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * Read / write core
 * ------------------------------------------------------------------ */

/** The current database. The result is shared: never mutate it. */
async function readState(): Promise<DbFile> {
  const file = dbFile();
  const store = getStore();
  if (store.memory?.file === file) return store.memory.db;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    let key: string;
    try {
      key = statKey(file, await stat(file));
    } catch (error) {
      if (errorCode(error) !== "ENOENT") {
        throw toStorageError("reading the database file", error);
      }
      const memory = await createSeededFile(file);
      if (memory) return memory;
      continue;
    }

    if (store.cache?.key === key) return store.cache.db;

    let raw: string;
    try {
      raw = await readFile(file, "utf8");
    } catch (error) {
      if (errorCode(error) === "ENOENT") continue;
      throw toStorageError("reading the database file", error);
    }

    const parsed = parseDb(raw);
    if (!parsed) {
      const memory = await quarantine(file, key);
      if (memory) return memory;
      continue;
    }

    // A hand-made or older file that was never seeded: show the demos from
    // memory; the first write persists them together with `seeded_at`.
    const db = parsed.meta.seeded_at ? parsed : withSeed(parsed);
    store.cache = { key, db };
    return db;
  }
  throw new StorageUnavailableError(
    "Local storage could not settle on a database file after several attempts.",
  );
}

/** Atomic replace: temp file in the same directory, then rename over the target. */
async function writeDb(db: DbFile): Promise<void> {
  const file = dbFile();
  const store = getStore();
  if (store.memory?.file === file) {
    throw new StorageUnavailableError(READ_ONLY_MESSAGE);
  }
  const tmp = tempPathFor(file);
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, serialize(db), { flag: "wx" });
    await rename(tmp, file);
    store.cache = null;
  } catch (error) {
    await removeQuietly(tmp);
    throw toStorageError("saving the database file", error);
  }
}

interface Mutation<T> {
  result: T;
  /** `false` skips the disk write (nothing changed). */
  write: boolean;
}

/**
 * Every mutation goes through one promise chain: read the latest file,
 * apply the change to a private copy, write atomically.
 */
function mutate<T>(
  change: (db: DbFile, now: string) => Mutation<T>,
): Promise<T> {
  const store = getStore();
  const run = async (): Promise<T> => {
    const draft = structuredClone(await readState());
    const { result, write } = change(draft, new Date().toISOString());
    if (write) await writeDb(draft);
    return result;
  };
  const next = store.queue.then(run);
  store.queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

/* ------------------------------------------------------------------ *
 * Repository
 * ------------------------------------------------------------------ */

function newestFirst<T extends { created_at: string; id: string }>(
  items: T[],
): T[] {
  return [...items].sort(
    (a, b) =>
      b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
  );
}

function slugKey(slug: string): string {
  return slug.trim().toLowerCase();
}

export function createLocalRepository(): Repository {
  async function uploadFile(input: UploadInput): Promise<StoredImage> {
    const relative = buildImagePath(input.extension, new Date());
    const target = path.join(getLocalUploadDir(), ...relative.split("/"));
    try {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, input.bytes, { flag: "wx" });
    } catch (error) {
      throw toStorageError("saving the uploaded file", error);
    }
    return { url: `${UPLOAD.localUrlPrefix}/${relative}`, path: relative };
  }

  return {
    mode: "local",

    async listInvitations() {
      const db = await readState();
      return structuredClone(newestFirst(db.invitations));
    },

    async getInvitationById(id) {
      const db = await readState();
      const found = db.invitations.find((item) => item.id === id);
      return found ? structuredClone(found) : null;
    },

    async getInvitationBySlug(slug) {
      const key = slugKey(slug);
      const db = await readState();
      const found = db.invitations.find((item) => slugKey(item.slug) === key);
      return found ? structuredClone(found) : null;
    },

    async isSlugTaken(slug, exceptId) {
      const key = slugKey(slug);
      const db = await readState();
      return db.invitations.some(
        (item) => slugKey(item.slug) === key && item.id !== exceptId,
      );
    },

    createInvitation(input) {
      return mutate((db, now) => {
        const key = slugKey(input.slug);
        if (db.invitations.some((item) => slugKey(item.slug) === key)) {
          throw new SlugTakenError(input.slug);
        }
        const invitation = buildInvitation(input, now);
        db.invitations.push(invitation);
        return { result: invitation, write: true };
      });
    },

    updateInvitation(id, patch) {
      return mutate((db, now) => {
        const index = db.invitations.findIndex((item) => item.id === id);
        if (index === -1) return { result: null, write: false };
        if (patch.slug !== undefined) {
          const key = slugKey(patch.slug);
          if (
            db.invitations.some(
              (item) => item.id !== id && slugKey(item.slug) === key,
            )
          ) {
            throw new SlugTakenError(patch.slug);
          }
        }
        const updated = mergeInvitation(db.invitations[index], patch, now);
        db.invitations[index] = updated;
        return { result: updated, write: true };
      });
    },

    deleteInvitation(id) {
      return mutate((db) => {
        const index = db.invitations.findIndex((item) => item.id === id);
        if (index === -1) return { result: null, write: false };
        const [removed] = db.invitations.splice(index, 1);
        db.wishes = db.wishes.filter((wish) => wish.invitation_id !== id);
        return { result: removed, write: true };
      });
    },

    async listWishes(invitationId, options) {
      const db = await readState();
      const wishes = newestFirst(
        db.wishes.filter((wish) => wish.invitation_id === invitationId),
      );
      const limit = options?.limit;
      const capped =
        typeof limit === "number" && Number.isFinite(limit) && limit >= 0
          ? wishes.slice(0, Math.floor(limit))
          : wishes;
      return structuredClone(capped);
    },

    async getWishStats() {
      const db = await readState();
      const stats: Record<string, WishStats> = {};
      for (const wish of db.wishes) {
        const entry = (stats[wish.invitation_id] ??= { ...EMPTY_WISH_STATS });
        entry.total += 1;
        if (wish.attending === "yes") {
          entry.attending_yes += 1;
          entry.guests += wish.guest_count;
        } else if (wish.attending === "no") {
          entry.attending_no += 1;
        }
      }
      return stats;
    },

    createWish(input) {
      return mutate((db, now) => {
        if (!db.invitations.some((item) => item.id === input.invitation_id)) {
          throw new Error(MISSING_INVITATION_MESSAGE);
        }
        const wish = buildWish(input, now);
        db.wishes.push(wish);
        return { result: wish, write: true };
      });
    },

    deleteWish(id) {
      return mutate((db) => {
        const index = db.wishes.findIndex((item) => item.id === id);
        if (index === -1) return { result: null, write: false };
        const [removed] = db.wishes.splice(index, 1);
        return { result: removed, write: true };
      });
    },

    async getSettings() {
      const db = await readState();
      return structuredClone(db.settings);
    },

    updateSettings(patch) {
      return mutate((db, now) => {
        db.settings = applySettingsPatch(db.settings, patch, now);
        return { result: structuredClone(db.settings), write: true };
      });
    },

    uploadFile,
    uploadImage: uploadFile,

    async deleteImages(urls) {
      const prefix = `${UPLOAD.localUrlPrefix}/`;
      const root = getLocalUploadDir();
      await Promise.all(
        urls.map(async (url) => {
          if (!url.startsWith(prefix)) return;
          const segments = url.slice(prefix.length).split("/");
          // Only names `uploadFile` produces: no traversal, no stray characters,
          // and an image or audio extension.
          if (
            segments.some((segment) => !UPLOAD_SEGMENT.test(segment) || /^\.+$/.test(segment)) ||
            !hasUploadExtension(segments[segments.length - 1])
          ) {
            return;
          }
          try {
            await unlink(path.join(root, ...segments));
          } catch (error) {
            if (errorCode(error) !== "ENOENT") {
              console.warn(`[storage] could not remove ${url}:`, error);
            }
          }
        }),
      );
    },
  };
}
