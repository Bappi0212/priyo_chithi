import { UPLOAD } from "@/lib/constants";
import type { ApiResult, ImageAsset } from "@/lib/types";
import { apiFetch, getErrorMessage } from "./api";
import { compressImage } from "./compress-image";

interface UploadResponse {
  url: string;
  width: number | null;
  height: number | null;
  bytes: number;
}

export interface UploadImageOptions {
  signal?: AbortSignal;
  /** Called when the work moves from shrinking the photo to sending it. */
  onStage?: (stage: "compressing" | "uploading") => void;
}

const EXTENSIONS: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

function baseName(name: string): string {
  const stem = name.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-");
  return stem.replace(/^-+|-+$/g, "").slice(0, 40) || "photo";
}

/**
 * Compresses `file` in the browser, uploads it to `/api/upload` and resolves
 * with the stored image. Throws an `Error` whose message is safe to show.
 */
export async function uploadImage(
  file: File,
  options: UploadImageOptions = {},
): Promise<ImageAsset> {
  options.onStage?.("compressing");
  const compressed = await compressImage(file);
  options.onStage?.("uploading");
  const extension = EXTENSIONS[compressed.type] ?? "webp";

  const form = new FormData();
  form.append("file", compressed.blob, `${baseName(file.name)}.${extension}`);

  const result: ApiResult<UploadResponse> = await apiFetch<UploadResponse>(
    "/api/upload",
    { method: "POST", body: form, signal: options.signal },
  );
  if (!result.ok) throw new Error(getErrorMessage(result));

  return {
    url: result.data.url,
    width: result.data.width ?? compressed.width,
    height: result.data.height ?? compressed.height,
    caption: "",
  };
}

/* ------------------------------------------------------------------ *
 * Voiceover audio and subtitles
 * ------------------------------------------------------------------ */

export interface UploadAudioOptions {
  signal?: AbortSignal;
}

const AUDIO_EXTENSION = /\.(mp3|m4a|wav)$/i;
const AUDIO_MIME = /^audio\/(mpeg|mp3|mp4|x-m4a|m4a|wav|x-wav|wave|vnd\.wave)$/i;

function formatMegabytes(bytes: number): string {
  return String(Number((bytes / (1024 * 1024)).toFixed(1)));
}

/**
 * Uploads a voiceover recording to `/api/upload` exactly as it is (no
 * compression). The type and size are checked first so a wrong or oversized
 * file is refused before it is sent. Throws an `Error` whose message is safe
 * to show.
 */
export async function uploadAudio(
  file: File,
  options: UploadAudioOptions = {},
): Promise<{ url: string; bytes: number }> {
  // Phones often leave `type` empty, so the extension counts as well; the server sniffs the bytes anyway.
  if (!AUDIO_EXTENSION.test(file.name) && !(file.type && AUDIO_MIME.test(file.type))) {
    throw new Error("Please choose an MP3, M4A or WAV audio file.");
  }
  if (file.size === 0) {
    throw new Error("This audio file is empty. Please choose another one.");
  }
  if (file.size > UPLOAD.audio.maxBytes) {
    throw new Error(
      `This recording is ${formatMegabytes(file.size)} MB; the limit is ${formatMegabytes(UPLOAD.audio.maxBytes)} MB. ` +
        "Export a shorter or lower-bitrate MP3, or upload it elsewhere and paste the link instead.",
    );
  }

  const form = new FormData();
  form.append("file", file, file.name);

  const result: ApiResult<UploadResponse> = await apiFetch<UploadResponse>(
    "/api/upload",
    { method: "POST", body: form, signal: options.signal },
  );
  if (!result.ok) throw new Error(getErrorMessage(result));
  return { url: result.data.url, bytes: result.data.bytes };
}

const SRT_EXTENSION = /\.(srt|vtt|txt)$/i;

/**
 * Reads a subtitle file in the browser (it is stored inside the invitation,
 * never uploaded). UTF-8 with the byte-order mark removed.
 */
export async function readSrtFile(file: File): Promise<string> {
  if (!SRT_EXTENSION.test(file.name)) {
    throw new Error("Please choose a subtitle file ending in .srt, .vtt or .txt.");
  }
  if (file.size > UPLOAD.srt.maxBytes) {
    throw new Error(
      `This subtitle file is larger than ${Math.round(UPLOAD.srt.maxBytes / 1024)} KB. Please choose the .srt file itself.`,
    );
  }
  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new Error("This subtitle file could not be read. Please choose another one.");
  }
  // `File.text()` decodes UTF-8 but keeps a BOM as U+FEFF.
  return text.replace(/^\uFEFF/, "");
}
