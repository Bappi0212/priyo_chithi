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
};

/** The active repository (local JSON or Supabase). Server-only. */
export function getRepository(): Repository {
  const mode = getStorageMode();
  const existing = globalStore.__priyoChithiRepository;
  if (existing && existing.mode === mode) return existing.repository;

  const repository =
    mode === "supabase" ? createSupabaseRepository() : createLocalRepository();
  globalStore.__priyoChithiRepository = { mode, repository };
  return repository;
}
