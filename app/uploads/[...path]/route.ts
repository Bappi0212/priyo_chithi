import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { getLocalUploadDir } from "@/lib/storage/local";

/**
 * Fallback file server for local-mode uploads. Next's static server only knows
 * the files that existed at build time, so images uploaded afterwards are
 * served from here, out of the same folder the local adapter writes to
 * (including the `PRIYOCHITHI_UPLOAD_DIR` override). Static files that do
 * exist are served before this runs.
 */

const SEGMENT = /^[A-Za-z0-9._-]+$/;
const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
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

export async function GET(_request: Request, { params }: Context): Promise<Response> {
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

    const file = await readFile(realTarget);
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(file.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return notFound();
  }
}
