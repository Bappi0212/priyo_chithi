/**
 * HTTP byte ranges (RFC 9110 section 14) for `/uploads`, as a pure function so
 * the edge cases can be tested without a server.
 */

export type ByteRange =
  /** No usable `Range` header (absent, malformed, multi-range): send the whole file with 200. */
  | { kind: "full" }
  /** Send bytes `start..end` (both inclusive, `end < size`) with 206. */
  | { kind: "partial"; start: number; end: number }
  /** Nothing in the file matches: 416 with a `Content-Range` of `bytes`, a star and the size. */
  | { kind: "unsatisfiable" };

const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/i;

/**
 * Interprets a `Range` header against a file of `size` bytes.
 *
 * - `bytes=a-b`, `bytes=a-`, `bytes=-n` → `partial` (clamped to the file).
 * - A start at or past the end, a zero-length suffix, or any range on an empty
 *   file → `unsatisfiable`.
 * - Anything else (other units, several ranges, `bytes=5-2`, garbage) is
 *   ignored: the server may answer a Range request with the full file.
 */
export function parseRange(header: string | null | undefined, size: number): ByteRange {
  if (!header) return { kind: "full" };
  const match = SINGLE_RANGE.exec(header.trim());
  if (!match) return { kind: "full" };
  const [, first, last] = match;
  if (first === "" && last === "") return { kind: "full" };

  // Numbers beyond 2^53 lose precision but still compare correctly against `size`.
  if (first === "") {
    // Suffix range: the last `n` bytes.
    const count = Number(last);
    if (count === 0 || size === 0) return { kind: "unsatisfiable" };
    return { kind: "partial", start: Math.max(0, size - count), end: size - 1 };
  }

  const start = Number(first);
  if (last !== "" && Number(last) < start) return { kind: "full" };
  if (start >= size) return { kind: "unsatisfiable" };
  const end = last === "" ? size - 1 : Math.min(Number(last), size - 1);
  return { kind: "partial", start, end };
}
