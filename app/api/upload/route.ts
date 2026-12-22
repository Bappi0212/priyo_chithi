import { requireAdminApi } from "@/lib/auth/server";
import { UPLOAD } from "@/lib/constants";
import { handleRouteError, jsonError, jsonOk } from "@/lib/server/api";
import { ImageRejectedError, prepareImage, sniffImageType } from "@/lib/server/image";
import { getRepository } from "@/lib/storage";

/** Multipart framing adds a little on top of the file itself. */
const MULTIPART_OVERHEAD = 64 * 1024;
const MAX_BODY_BYTES = UPLOAD.maxBytes + MULTIPART_OVERHEAD;

const tooLarge = () =>
  jsonError(
    413,
    "payload_too_large",
    `Images can be at most ${Math.round(UPLOAD.maxBytes / (1024 * 1024))} MB.`,
  );

const invalidBody = () =>
  jsonError(400, "invalid_body", 'Send the image as multipart form data in the field "file".');

/**
 * The raw body, read chunk by chunk and abandoned as soon as it passes
 * `maxBytes` — a chunked request without Content-Length cannot make the
 * server buffer more than the cap. `null` means "too large".
 */
async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const declared = Number(request.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return tooLarge();

    let form: FormData;
    try {
      const body = await readBoundedBody(request, MAX_BODY_BYTES);
      if (body === null) return tooLarge();
      form = await new Response(body, {
        headers: { "Content-Type": request.headers.get("content-type") ?? "" },
      }).formData();
    } catch {
      return invalidBody();
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return jsonError(400, "missing_file", 'Attach an image in the form field "file".');
    }
    if (file.size > UPLOAD.maxBytes) return tooLarge();

    const bytes = new Uint8Array(await file.arrayBuffer());
    const sniffed = sniffImageType(bytes);
    if (!sniffed) {
      return jsonError(415, "unsupported_media_type", "Only JPEG, PNG and WebP images are accepted.");
    }

    let prepared: Awaited<ReturnType<typeof prepareImage>>;
    try {
      prepared = await prepareImage(bytes, sniffed);
    } catch (error) {
      if (!(error instanceof ImageRejectedError)) throw error;
      return jsonError(
        415,
        "unsupported_media_type",
        "This image could not be read, or its dimensions are far too large. Export it again as a normal JPEG, PNG or WebP photo.",
      );
    }
    // The stored bytes (re-encoded, or the original when sharp is missing) must
    // also fit the limit: the Supabase bucket enforces the same 4 MiB cap.
    if (prepared.bytes.byteLength > UPLOAD.maxBytes) return tooLarge();

    const stored = await getRepository().uploadImage({
      bytes: prepared.bytes,
      contentType: prepared.contentType,
      extension: prepared.extension,
    });

    return jsonOk(
      {
        url: stored.url,
        width: prepared.width,
        height: prepared.height,
        bytes: prepared.bytes.byteLength,
      },
      201,
    );
  } catch (error) {
    return handleRouteError(error, "api/upload POST");
  }
}
