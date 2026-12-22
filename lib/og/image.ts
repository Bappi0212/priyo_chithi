import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Cover-image loading for the share card.
 *
 * Only two kinds of source are ever read:
 * - site-relative paths (`/uploads/…`, `/demo/…`) — read from `public/` with
 *   fs; anything that resolves outside `public/` is rejected;
 * - `https://` URLs on the configured Supabase host's public storage path,
 *   fetched with a timeout and a byte cap.
 * Everything else yields `null` and the card falls back to its typographic
 * layout. Nothing here throws for a bad source. A remote fetch that fails in
 * a way that may pass (network error, timeout, HTTP 429/5xx) is reported as
 * `transient`, so the caller can avoid caching the photo-less card for long.
 */

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 4000;
const MAX_INPUT_PIXELS = 50_000_000;
const RASTER_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);

/** A remote source that could not be fetched this time but may work on a retry. */
const TRANSIENT = Symbol("transient");

function publicDir(): string {
  return path.join(process.cwd(), "public");
}

async function readPublicFile(url: string): Promise<{ bytes: Buffer; svg: boolean } | null> {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(url, "http://local.invalid").pathname);
  } catch {
    return null;
  }
  if (pathname.includes("\0")) return null;

  const root = publicDir();
  const resolved = path.resolve(root, `.${pathname}`);
  if (!resolved.startsWith(`${root}${path.sep}`)) return null;

  const extension = path.extname(resolved).toLowerCase();
  const svg = extension === ".svg";
  if (!svg && !RASTER_EXTENSIONS.has(extension)) return null;

  try {
    const stat = await fs.stat(resolved);
    if (!stat.isFile() || stat.size > MAX_SOURCE_BYTES) return null;
    // Re-check after symlink resolution.
    const real = await fs.realpath(resolved);
    const realRoot = await fs.realpath(root);
    if (!real.startsWith(`${realRoot}${path.sep}`)) return null;
    return { bytes: await fs.readFile(real), svg };
  } catch {
    return null;
  }
}

function supabaseHost(): string | null {
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!configured) return null;
  try {
    return new URL(configured).host;
  } catch {
    return null;
  }
}

async function fetchStorageObject(url: string): Promise<Buffer | null | typeof TRANSIENT> {
  const host = supabaseHost();
  if (!host) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.host !== host ||
    parsed.username ||
    parsed.password ||
    !parsed.pathname.startsWith("/storage/v1/object/public/")
  ) {
    return null;
  }

  try {
    const response = await fetch(parsed, {
      redirect: "error",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "image/webp,image/jpeg,image/png,image/*;q=0.8" },
    });
    if (response.status === 429 || response.status >= 500) return TRANSIENT;
    if (!response.ok || !response.body) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.startsWith("image/") || type.includes("svg")) return null;
    const declared = Number(response.headers.get("content-length") ?? "0");
    if (declared > MAX_SOURCE_BYTES) return null;

    const chunks: Uint8Array[] = [];
    let total = 0;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_SOURCE_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } catch {
    // Timeout, DNS / connection failure or a broken stream.
    return TRANSIENT;
  }
}

/** Raw bytes of an allowed cover source, or `null`. */
async function loadSource(
  url: string,
): Promise<{ bytes: Buffer; svg: boolean } | null | typeof TRANSIENT> {
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return readPublicFile(trimmed);
  if (/^https:\/\//i.test(trimmed)) {
    const bytes = await fetchStorageObject(trimmed);
    if (bytes === TRANSIENT) return TRANSIENT;
    return bytes ? { bytes, svg: false } : null;
  }
  return null;
}

export interface CoverFrame {
  width: number;
  height: number;
  /** SVG path (in frame-local px) of the visible area; everything outside is cleared. */
  maskPath: string;
}

/**
 * Load `url`, crop it to `frame` (cover fit, attention-weighted) and clear
 * everything outside `frame.maskPath`. `raster` is a PNG with alpha, or `null`
 * when the source is not allowed, missing or not a decodable image;
 * `transient` is `true` when it may load on a later attempt.
 */
export async function loadCoverRaster(
  url: string,
  frame: CoverFrame,
): Promise<{ raster: Buffer | null; transient: boolean }> {
  const source = await loadSource(url);
  if (source === TRANSIENT) return { raster: null, transient: true };
  if (!source) return { raster: null, transient: false };

  try {
    const input = sharp(source.bytes, {
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: "error",
      // Rasterise vector covers generously so the crop stays crisp.
      ...(source.svg ? { density: 144 } : {}),
    });
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}"><path d="${frame.maskPath}" fill="#fff"/></svg>`,
    );
    const raster = await input
      .rotate()
      .resize(frame.width, frame.height, {
        fit: "cover",
        position: source.svg ? "centre" : sharp.strategy.attention,
      })
      .ensureAlpha()
      .composite([{ input: mask, blend: "dest-in" }])
      .png()
      .toBuffer();
    return { raster, transient: false };
  } catch {
    return { raster: null, transient: false };
  }
}
