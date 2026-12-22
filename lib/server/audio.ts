/**
 * Audio upload hygiene: identify the real format from magic bytes. The
 * declared content type and the file name are never trusted. Pure functions
 * with no imports, so they are cheap to unit-test; the canonical content type
 * for each format lives in `UPLOAD.audio.types` (lib/constants.ts).
 */

export type SniffedAudio = "mp3" | "m4a" | "wav";

/** Compatible brands accepted in an ISO base-media `ftyp` box. */
const M4A_BRANDS: ReadonlySet<string> = new Set([
  "M4A ",
  "M4B ",
  "mp42",
  "mp41",
  "isom",
  "iso2",
]);

/** The largest `ftyp` box worth scanning for compatible brands. */
const MAX_FTYP_BYTES = 256;

function ascii(bytes: Uint8Array, start: number, length: number): string {
  let out = "";
  for (let i = start; i < start + length; i += 1) out += String.fromCharCode(bytes[i]);
  return out;
}

/**
 * MP3: an ID3v2 tag, or an MPEG audio frame header: 11 sync bits, then a
 * version (not the reserved 01), a layer (not the reserved 00) and a usable
 * bitrate and sample-rate index. AAC/ADTS (layer bits 00) and JPEG (0xFF 0xD8)
 * therefore do not pass.
 */
function isMp3(bytes: Uint8Array): boolean {
  if (bytes.length >= 10 && ascii(bytes, 0, 3) === "ID3") return true;
  if (bytes.length < 4 || bytes[0] !== 0xff || (bytes[1] & 0xe0) !== 0xe0) return false;
  const version = (bytes[1] >> 3) & 0b11;
  const layer = (bytes[1] >> 1) & 0b11;
  const bitrateIndex = bytes[2] >> 4;
  const sampleRateIndex = (bytes[2] >> 2) & 0b11;
  return version !== 0b01 && layer !== 0b00 && bitrateIndex !== 0b1111 && sampleRateIndex !== 0b11;
}

/** M4A: `ftyp` at offset 4 with a known major or compatible brand. */
function isM4a(bytes: Uint8Array): boolean {
  if (bytes.length < 12 || ascii(bytes, 4, 4) !== "ftyp") return false;
  if (M4A_BRANDS.has(ascii(bytes, 8, 4))) return true;
  const declared = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  const end = Math.min(declared, bytes.length, MAX_FTYP_BYTES);
  // Compatible brands follow the major brand and its minor version (offset 16).
  for (let offset = 16; offset + 4 <= end; offset += 4) {
    if (M4A_BRANDS.has(ascii(bytes, offset, 4))) return true;
  }
  return false;
}

/** WAV: `RIFF` <size> `WAVE`. */
function isWav(bytes: Uint8Array): boolean {
  return bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WAVE";
}

/** The audio format of `bytes`, or `null` when it is not an accepted one. */
export function sniffAudioType(bytes: Uint8Array): SniffedAudio | null {
  if (isWav(bytes)) return "wav";
  if (isM4a(bytes)) return "m4a";
  if (isMp3(bytes)) return "mp3";
  return null;
}
