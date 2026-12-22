import { requireAdminApi } from "@/lib/auth/server";
import { UPLOAD } from "@/lib/constants";
import { handleRouteError, jsonError, jsonOk } from "@/lib/server/api";
import { sniffAudioType } from "@/lib/server/audio";
import { ImageRejectedError, prepareImage, sniffImageType } from "@/lib/server/image";
import { getRepository } from "@/lib/storage";

/** Multipart framing adds a little on top of the file itself. */
const MULTIPART_OVERHEAD = 64 * 1024;
/** The request-body ceiling is the larger of the two per-kind caps. */
const MAX_FILE_BYTES = Math.max(UPLOAD.maxBytes, UPLOAD.audio.maxBytes);
const MAX_BODY_BYTES = MAX_FILE_BYTES + MULTIPART_OVERHEAD;

const megabytes = (bytes: number) => Number((bytes / (1024 * 1024)).toFixed(1));

const IMAGE_TOO_LARGE = `Images can be at most ${megabytes(UPLOAD.maxBytes)} MB.`;
const AUDIO_TOO_LARGE =
  `Voiceover recordings can be at most ${megabytes(UPLOAD.audio.maxBytes)} MB. ` +
  "Use a shorter or lower-bitrate MP3, or host the recording elsewhere and paste its link.";

const tooLarge = (message: string) => jsonError(413, "payload_too_large", message);

/** Before the file type is known: state both limits. */
const bodyTooLarge = () =>
  tooLarge(
    `This file is too large. Images can be at most ${megabytes(UPLOAD.maxBytes)} MB and voiceover recordings at most ${megabytes(UPLOAD.audio.maxBytes)} MB. ` +
      "Use a smaller photo, or a shorter or lower-bitrate MP3 (or paste a link to a recording hosted elsewhere).",
  );

const invalidBody = () =>
  jsonError(400, "invalid_body", 'Send the file as multipart form data in the field "file".');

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
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return bodyTooLarge();

    let form: FormData;
    try {
      const body = await readBoundedBody(request, MAX_BODY_BYTES);
      if (body === null) return bodyTooLarge();
      form = await new Response(body, {
        headers: { "Content-Type": request.headers.get("content-type") ?? "" },
      }).formData();
    } catch {
      return invalidBody();
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return jsonError(400, "missing_file", 'Attach a file in the form field "file".');
    }
    if (file.size > MAX_FILE_BYTES) {
      // Peek at the first bytes only, to name the right limit in the message.
      const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
      if (sniffAudioType(head)) return tooLarge(AUDIO_TOO_LARGE);
      if (sniffImageType(head)) return tooLarge(IMAGE_TOO_LARGE);
      return bodyTooLarge();
    }

    // The bytes decide the kind; the declared type and the file name are ignored.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const audio = sniffAudioType(bytes);
    if (audio) {
      if (bytes.byteLength > UPLOAD.audio.maxBytes) return tooLarge(AUDIO_TOO_LARGE);
      const contentType = UPLOAD.audio.types[audio];
      // Stored unchanged: no re-encoding.
      const stored = await getRepository().uploadFile({ bytes, contentType, extension: audio });
      return jsonOk(
        { url: stored.url, bytes: bytes.byteLength, kind: "audio" as const, contentType },
        201,
      );
    }

    const sniffed = sniffImageType(bytes);
    if (!sniffed) {
      return jsonError(
        415,
        "unsupported_media_type",
        "Only JPEG, PNG and WebP images and MP3, M4A and WAV audio are accepted.",
      );
    }
    if (file.size > UPLOAD.maxBytes) return tooLarge(IMAGE_TOO_LARGE);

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
    if (prepared.bytes.byteLength > UPLOAD.maxBytes) return tooLarge(IMAGE_TOO_LARGE);

    const stored = await getRepository().uploadFile({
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
        kind: "image" as const,
      },
      201,
    );
  } catch (error) {
    return handleRouteError(error, "api/upload POST");
  }
}
