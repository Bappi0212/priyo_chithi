import "server-only";

import { SlugTakenError, StorageUnavailableError } from "../storage/types";

/**
 * Error classification that survives duplicated module instances (the dev
 * server can load a storage adapter and a Route Handler against different
 * copies of the same class), so `instanceof` alone is not trusted.
 */

function hasName(error: unknown, name: string): boolean {
  return error instanceof Error && error.name === name;
}

export function isSlugTakenError(error: unknown): error is SlugTakenError {
  return error instanceof SlugTakenError || hasName(error, "SlugTakenError");
}

export function isStorageUnavailableError(
  error: unknown,
): error is StorageUnavailableError {
  return (
    error instanceof StorageUnavailableError ||
    hasName(error, "StorageUnavailableError")
  );
}
