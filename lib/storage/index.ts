import "server-only";

import { createLocalRepository } from "./local";
import { createSupabaseRepository } from "./supabase";
import type { Repository, StorageMode } from "./types";

export * from "./types";

/**
 * Storage mode is decided purely by environment:
 * both Supabase variables present → `supabase`, otherwise → `local`.
 */
export function getStorageMode(): StorageMode {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    ? "supabase"
    : "local";
}

// One repository per server process. Stored on globalThis so dev-mode HMR
// (which re-evaluates modules) keeps a single instance and a single write queue.
const globalStore = globalThis as typeof globalThis & {
  __priyoChithiRepository?: { mode: StorageMode; repository: Repository };
  __priyoChithiHalfConfigWarned?: boolean;
};

/**
 * Exactly one Supabase variable set is almost always a typo or a value pasted
 * into the wrong slot. The app still runs in local mode, but says which
 * variable is missing, once per server process (names only, never values).
 */
function warnIfHalfConfigured(): void {
  if (globalStore.__priyoChithiHalfConfigWarned) return;
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const hasKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  if (hasUrl === hasKey) return;
  globalStore.__priyoChithiHalfConfigWarned = true;
  const missing = hasUrl ? "SUPABASE_SERVICE_ROLE_KEY" : "NEXT_PUBLIC_SUPABASE_URL";
  const present = hasUrl ? "NEXT_PUBLIC_SUPABASE_URL" : "SUPABASE_SERVICE_ROLE_KEY";
  console.warn(
    `[storage] ${present} is set but ${missing} is empty, so the app is running in LOCAL mode ` +
      "(JSON file; read-only on serverless hosting). Set both variables to use Supabase.",
  );
}

/** The active repository (local JSON or Supabase). Server-only. */
export function getRepository(): Repository {
  const mode = getStorageMode();
  const existing = globalStore.__priyoChithiRepository;
  if (existing && existing.mode === mode) return existing.repository;

  if (mode === "local") warnIfHalfConfigured();
  const repository =
    mode === "supabase" ? createSupabaseRepository() : createLocalRepository();
  globalStore.__priyoChithiRepository = { mode, repository };
  return repository;
}
