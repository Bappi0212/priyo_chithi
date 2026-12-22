import { open, realpath } from "node:fs/promises";
import path from "node:path";
import { parseRange } from "@/lib/server/range";
import { getLocalUploadDir } from "@/lib/storage/local";

/**
 * Fallback file server for local-mode uploads. Next's static server only knows
 * the files that existed at build time, so images and voiceover recordings
 * uploaded afterwards are served from here, out of the same folder the local
 * adapter writes to (including the `PRIYOCHITHI_UPLOAD_DIR` override). Static
 * files that do exist are served before this runs.
 *
 * Audio needs HTTP byte ranges: browsers probe and seek a recording with
 * `Range` requests, and iOS Safari will not play audio from a server that
 * ignores them. Only the requested slice is read from disk.
 *
 * No explicit `HEAD`: Next implements it by calling `GET` (see
 * `autoImplementMethods`), and `GET` skips reading the file for it.
 */

const SEGMENT = /^[A-Za-z0-9._-]+$/;
const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
};

type Context = { params: Promise<{ path: string[] }> };

const notFound = () =>
  new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });

function isInside(root: string, target: string): boolean {
  return target.startsWith(root + path.sep);
}

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const { path: segments } = await params;
  if (
    segments.length === 0 ||
    segments.some((segment) => !SEGMENT.test(segment) || /^\.+$/.test(segment))
  ) {
    return notFound();
  }

  const contentType = CONTENT_TYPES[path.extname(segments[segments.length - 1]).toLowerCase()];
  if (!contentType) return notFound();

  const root = getLocalUploadDir();
  const resolved = path.resolve(root, ...segments);
  if (!isInside(root, resolved)) return notFound();

  try {
    // A symlink inside the folder must not lead anywhere outside it.
    const [realRoot, realTarget] = await Promise.all([realpath(root), realpath(resolved)]);
    if (!isInside(realRoot, realTarget)) return notFound();

    const handle = await open(realTarget, "r");
    try {
      const info = await handle.stat();
      if (!info.isFile()) return notFound();
      const size = info.size;

      const headers: Record<string, string> = {
        "Content-Type": contentType,
        "Accept-Ranges": "bytes",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      };

      // We send no validator (ETag / Last-Modified), so a conditional range
      // (`If-Range`) cannot be matched: answer with the whole file instead.
      const range = request.headers.has("if-range")
        ? ({ kind: "full" } as const)
        : parseRange(request.headers.get("range"), size);

      if (range.kind === "unsatisfiable") {
        return new Response(null, {
          status: 416,
          headers: {
            "Accept-Ranges": "bytes",
            "Content-Range": `bytes */${size}`,
            "Cache-Control": "no-store",
          },
        });
      }

      const start = range.kind === "partial" ? range.start : 0;
      const length = range.kind === "partial" ? range.end - range.start + 1 : size;
      headers["Content-Length"] = String(length);
      if (range.kind === "partial") {
        headers["Content-Range"] = `bytes ${start}-${range.end}/${size}`;
      }
      const status = range.kind === "partial" ? 206 : 200;

      if (request.method === "HEAD") return new Response(null, { status, headers });

      const body = new Uint8Array(length);
      let filled = 0;
      while (filled < length) {
        const { bytesRead } = await handle.read(body, filled, length - filled, start + filled);
        if (bytesRead === 0) break;
        filled += bytesRead;
      }
      // The file shrank between stat and read: do not claim bytes we do not have.
      if (filled < length) return notFound();
      return new Response(body, { status, headers });
    } finally {
      await handle.close();
    }
  } catch {
    return notFound();
  }
}
