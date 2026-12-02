import "server-only";

import type { UploadInput } from "../storage/types";

/**
 * Upload hygiene: identify the real image type from magic bytes (the declared
 * content type is never trusted) and normalise it to a lean WebP.
 */

export type SniffedImage = "jpeg" | "png" | "webp";

/** Longest edge of a stored image, px. */
export const STORED_MAX_DIMENSION = 1600;
const WEBP_QUALITY = 82;
/** Refuse decompression bombs: ~64 megapixels is far beyond any phone photo. */
const MAX_INPUT_PIXELS = 64_000_000;

export function sniffImageType(bytes: Uint8Array): SniffedImage | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }
  // RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

const FORMATS: Record<SniffedImage, Pick<UploadInput, "contentType" | "extension">> = {
  jpeg: { contentType: "image/jpeg", extension: "jpg" },
  png: { contentType: "image/png", extension: "png" },
  webp: { contentType: "image/webp", extension: "webp" },
};

export interface PreparedImage extends UploadInput {
  width: number | null;
  height: number | null;
}

/**
 * The bytes carry a valid image signature but cannot be decoded, or the image
 * is larger than {@link MAX_INPUT_PIXELS} (a decompression bomb). Such files
 * are refused, never stored as they are.
 */
export class ImageRejectedError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ImageRejectedError";
  }
}

type Sharp = (typeof import("sharp"))["default"];

async function loadSharp(): Promise<Sharp | null> {
  try {
    return (await import("sharp")).default;
  } catch (error) {
    console.warn(
      "[upload] sharp is unavailable, storing the original bytes:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

/**
 * Auto-orients, fits inside 1600px (never enlarging), strips metadata and
 * encodes WebP. Only when sharp itself cannot be loaded are the sniffed
 * original bytes stored unchanged.
 *
 * @throws {ImageRejectedError} when sharp cannot decode the file or it exceeds the pixel limit.
 */
export async function prepareImage(
  bytes: Uint8Array,
  sniffed: SniffedImage,
): Promise<PreparedImage> {
  const sharp = await loadSharp();
  if (!sharp) return { bytes, ...FORMATS[sniffed], width: null, height: null };

  try {
    const { data, info } = await sharp(bytes, {
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: STORED_MAX_DIMENSION,
        height: STORED_MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer({ resolveWithObject: true });
    return {
      bytes: new Uint8Array(data),
      ...FORMATS.webp,
      width: info.width,
      height: info.height,
    };
  } catch (error) {
    throw new ImageRejectedError("The image could not be read or is too large.", {
      cause: error,
    });
  }
}
