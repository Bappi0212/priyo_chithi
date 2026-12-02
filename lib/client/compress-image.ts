import { UPLOAD } from "@/lib/constants";

export interface CompressImageOptions {
  /** Longest edge in px. Defaults to `UPLOAD.maxDimension`. */
  maxDimension?: number;
  /** Encoder quality 0–1. Defaults to `UPLOAD.clientQuality`. */
  quality?: number;
}

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
  /** MIME type of `blob`. */
  type: string;
  originalBytes: number;
}

/** Anything bigger than this is refused before we even try to decode it. */
const MAX_INPUT_BYTES = 40 * 1024 * 1024;
/** Decoded pixel budget — protects low-memory phones from huge panoramas. */
const MAX_INPUT_PIXELS = 100_000_000;

type Decoded = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

const isAccepted = (type: string) =>
  (UPLOAD.acceptedMime as readonly string[]).includes(type);

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall through to the <img> decoder (older Safari, odd formats).
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(
      "ছবিটি খোলা যায়নি। অন্য একটি JPG, PNG বা WebP ছবি বেছে নিন।",
    );
  }
}

async function encode(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  type: string,
  quality: number,
): Promise<Blob | null> {
  if (canvas instanceof HTMLCanvasElement) {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }
  try {
    return await canvas.convertToBlob({ type, quality });
  } catch {
    return null;
  }
}

/**
 * Shrinks and re-encodes a photo in the browser before upload, so a 12 MP
 * phone picture becomes a few hundred kB over mobile data.
 *
 * EXIF orientation is applied, the longest edge is capped (never upscaled),
 * and the result is WebP — or JPEG on browsers that cannot encode WebP from a
 * canvas. If re-encoding would make the file larger and the original is
 * already an accepted type within the size limit, the original is kept.
 * Rejects with a Bengali message the admin can read.
 */
export async function compressImage(
  file: File,
  options: CompressImageOptions = {},
): Promise<CompressedImage> {
  const maxDimension = options.maxDimension ?? UPLOAD.maxDimension;
  const quality = options.quality ?? UPLOAD.clientQuality;

  if (!file.type.startsWith("image/")) {
    throw new Error("এটি ছবির ফাইল নয়। JPG, PNG বা WebP ছবি বেছে নিন।");
  }
  if (file.size === 0) {
    throw new Error("ফাইলটি খালি। অন্য একটি ছবি বেছে নিন।");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("ছবিটি অনেক বড় (৪০ MB-এর বেশি)। ছোট আকারের ছবি বেছে নিন।");
  }

  const decoded = await decode(file);
  try {
    const { width: srcWidth, height: srcHeight } = decoded;
    if (!srcWidth || !srcHeight || srcWidth * srcHeight > MAX_INPUT_PIXELS) {
      throw new Error(
        "ছবির মাপ অস্বাভাবিক বড়। ছোট মাপের ছবি বেছে নিন।",
      );
    }

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
    const width = Math.max(1, Math.round(srcWidth * scale));
    const height = Math.max(1, Math.round(srcHeight * scale));

    const canvas: HTMLCanvasElement | OffscreenCanvas =
      typeof OffscreenCanvas === "function"
        ? new OffscreenCanvas(width, height)
        : Object.assign(document.createElement("canvas"), { width, height });
    const context = canvas.getContext("2d") as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (!context) {
      throw new Error("এই ব্রাউজারে ছবি প্রস্তুত করা যাচ্ছে না।");
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(decoded.source, 0, 0, width, height);

    let blob = await encode(canvas, "image/webp", quality);
    // Safari cannot encode WebP and silently answers with PNG.
    if (!blob || blob.type !== "image/webp") {
      blob = await encode(canvas, "image/jpeg", quality);
    }
    if (!blob) {
      throw new Error("ছবিটি প্রস্তুত করা যায়নি। আবার চেষ্টা করুন।");
    }

    const unchanged = scale === 1;
    if (
      unchanged &&
      blob.size >= file.size &&
      isAccepted(file.type) &&
      file.size <= UPLOAD.maxBytes
    ) {
      return {
        blob: file,
        width,
        height,
        type: file.type,
        originalBytes: file.size,
      };
    }

    return { blob, width, height, type: blob.type, originalBytes: file.size };
  } finally {
    decoded.release();
  }
}
