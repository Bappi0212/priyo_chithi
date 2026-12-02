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
