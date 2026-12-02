import "server-only";

import fs from "node:fs";
import path from "node:path";

/**
 * Text → SVG outlines for the share-card renderer.
 *
 * Bengali needs real OpenType shaping (conjuncts, reordered vowel signs,
 * reph), which satori and sharp's own text renderer cannot be trusted with.
 * Here every line is shaped with HarfBuzz (WASM) and each glyph is emitted as
 * an SVG `<path>`; the final SVG contains no text and no font references, so
 * rasterising it is identical on every platform.
 *
 * User text never enters the SVG as text — only path data and numbers.
 */

type HarfBuzz = typeof import("harfbuzzjs");
type HbFont = InstanceType<HarfBuzz["Font"]>;

/* ------------------------------------------------------------------ *
 * Fonts
 * ------------------------------------------------------------------ */

export type FontFamily = "serif" | "sans" | "display";

type FaceKey =
  | "bengali-regular"
  | "bengali-semibold"
  | "bengali-bold"
  | "hind-medium"
  | "hind-semibold"
  | "cormorant"
  | "cormorant-italic";

const FACE_FILES: Record<FaceKey, string> = {
  "bengali-regular": "NotoSerifBengali-Regular.ttf",
  "bengali-semibold": "NotoSerifBengali-SemiBold.ttf",
  "bengali-bold": "NotoSerifBengali-Bold.ttf",
  "hind-medium": "HindSiliguri-Medium.ttf",
  "hind-semibold": "HindSiliguri-SemiBold.ttf",
  cormorant: "CormorantGaramond-Variable.ttf",
  "cormorant-italic": "CormorantGaramond-Italic-Variable.ttf",
};

const VARIABLE_FACES: ReadonlySet<FaceKey> = new Set(["cormorant", "cormorant-italic"]);

interface LoadedFont {
  key: string;
  font: HbFont;
  upem: number;
  /** glyph id → SVG path data in font units (y up). */
  paths: Map<number, string>;
}

let harfbuzzPromise: Promise<HarfBuzz> | null = null;
const fileCache = new Map<FaceKey, Uint8Array>();
const fontCache = new Map<string, LoadedFont>();

function loadHarfBuzz(): Promise<HarfBuzz> {
  harfbuzzPromise ??= import("harfbuzzjs");
  return harfbuzzPromise;
}

function readFace(face: FaceKey): Uint8Array {
  let bytes = fileCache.get(face);
  if (!bytes) {
    bytes = new Uint8Array(
      fs.readFileSync(path.join(process.cwd(), "assets", "fonts", FACE_FILES[face])),
    );
    fileCache.set(face, bytes);
  }
  return bytes;
}

function getFont(hb: HarfBuzz, face: FaceKey, weight: number): LoadedFont {
  const wght = VARIABLE_FACES.has(face) ? Math.round(Math.min(700, Math.max(300, weight))) : 0;
  const key = `${face}@${wght}`;
  const cached = fontCache.get(key);
  if (cached) return cached;

  const hbFace = new hb.Face(new hb.Blob(readFace(face)));
  const font = new hb.Font(hbFace);
  if (wght) font.setVariations([new hb.Variation("wght", wght)]);
  const loaded: LoadedFont = { key, font, upem: hbFace.upem, paths: new Map() };
  fontCache.set(key, loaded);
  return loaded;
}

function glyphPath(font: LoadedFont, glyph: number): string {
  let d = font.paths.get(glyph);
  if (d === undefined) {
    d = font.font.glyphToPath(glyph);
    font.paths.set(glyph, d);
  }
  return d;
}

/* ------------------------------------------------------------------ *
 * Script itemisation
 * ------------------------------------------------------------------ */

type Script = "bn" | "latin";

const NEUTRAL = /[\s,.;:!?'"()[\]\-–‘’“”]/u;

function scriptOf(char: string): Script | null {
  const cp = char.codePointAt(0) ?? 0;
  // Bengali block, ZWNJ / ZWJ, devanagari dandas used in Bengali, dotted circle.
  if (
    (cp >= 0x0980 && cp <= 0x09ff) ||
    cp === 0x200c ||
    cp === 0x200d ||
    cp === 0x0964 ||
    cp === 0x0965 ||
    cp === 0x25cc
  ) {
    return "bn";
  }
  return NEUTRAL.test(char) ? null : "latin";
}

interface Run {
  text: string;
  script: Script;
}

/** Split text into Bengali / non-Bengali runs; spaces and light punctuation join the run around them. */
function itemize(text: string, fallback: Script): Run[] {
  const chars = Array.from(text);
  const scripts = chars.map(scriptOf);
  // Neutral characters inherit the previous script, or the next one at the start.
  let previous: Script | null = null;
  for (let i = 0; i < scripts.length; i += 1) {
    if (scripts[i] === null) scripts[i] = previous;
    else previous = scripts[i];
  }
  let next: Script = fallback;
  for (let i = scripts.length - 1; i >= 0; i -= 1) {
    if (scripts[i] === null) scripts[i] = next;
    else next = scripts[i] as Script;
  }

  const runs: Run[] = [];
  chars.forEach((char, i) => {
    const script = scripts[i] as Script;
    const last = runs[runs.length - 1];
    if (last && last.script === script) last.text += char;
    else runs.push({ text: char, script });
  });
  return runs;
}

/* ------------------------------------------------------------------ *
 * Styles
 * ------------------------------------------------------------------ */

export interface TextStyle {
  /** serif = Noto Serif Bengali (Latin in Cormorant); sans = Hind Siliguri; display = Cormorant (Bengali in Noto Serif Bengali). */
  family: FontFamily;
  size: number;
  weight?: number;
  italic?: boolean;
  /** Extra space between glyphs in em, applied to Latin runs only (never to Bengali). */
  tracking?: number;
}

interface FaceChoice {
  face: FaceKey;
  weight: number;
  /** Optical size correction relative to the requested font size. */
  scale: number;
}

function bengaliFace(weight: number): FaceKey {
  if (weight >= 650) return "bengali-bold";
  if (weight >= 550) return "bengali-semibold";
  return "bengali-regular";
}

/** Fonts to try for a run, in order. Later entries are per-glyph fallbacks. */
function faceChain(style: TextStyle, script: Script): FaceChoice[] {
  const weight = style.weight ?? 400;
  const hind: FaceChoice = { face: weight >= 600 ? "hind-semibold" : "hind-medium", weight, scale: 1 };
  const cormorant: FaceChoice = {
    face: style.italic ? "cormorant-italic" : "cormorant",
    weight,
    scale: style.family === "display" ? 1 : 1.12,
  };
  const bengali: FaceChoice = { face: bengaliFace(weight), weight, scale: style.family === "display" ? 0.86 : 1 };

  if (script === "bn") {
    if (style.family === "sans") return [hind, bengali];
    return [bengali, hind];
  }
  if (style.family === "sans") return [hind, cormorant, bengali];
  return [cormorant, hind, bengali];
}

/* ------------------------------------------------------------------ *
 * Shaping
 * ------------------------------------------------------------------ */

interface PlacedGlyph {
  font: LoadedFont;
  glyph: number;
  /** Position in em units relative to the line origin (y down). */
  x: number;
  y: number;
  /** Size multiplier for this glyph's font (optical correction). */
  scale: number;
}

interface ShapedEm {
  glyphs: PlacedGlyph[];
  /** Advance width in em. */
  width: number;
  /** Ink extents above / below the baseline, in em (both ≥ 0). */
  ascent: number;
  descent: number;
}

interface ShapedSegment {
  glyphs: { glyph: number; cluster: number; xAdvance: number; xOffset: number; yOffset: number }[];
}

function shapeWith(hb: HarfBuzz, font: LoadedFont, text: string): ShapedSegment {
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(font.font, buffer);
  const infos = buffer.getGlyphInfos();
  const positions = buffer.getGlyphPositions();
  return {
    glyphs: infos.map((info, i) => ({
      glyph: info.codepoint,
      cluster: info.cluster,
      xAdvance: positions[i].xAdvance,
      xOffset: positions[i].xOffset,
      yOffset: positions[i].yOffset,
    })),
  };
}

/**
 * Shape `text` with the first face of `chain`; any cluster that comes back as
 * .notdef (glyph 0) is re-shaped with the next face. A cluster no face can
 * draw is dropped rather than drawn as an empty box.
 */
function shapeChain(
  hb: HarfBuzz,
  text: string,
  chain: FaceChoice[],
  tracking: number,
  out: PlacedGlyph[],
  startX: number,
): number {
  if (!text) return startX;
  const [choice, ...rest] = chain;
  if (!choice) return startX;

  const font = getFont(hb, choice.face, choice.weight);
  const shaped = shapeWith(hb, font, text);
  const unit = choice.scale / font.upem;
  let x = startX;

  // Group consecutive glyphs by cluster so a broken cluster falls back as a whole.
  const clusterStarts = Array.from(new Set(shaped.glyphs.map((g) => g.cluster))).sort((a, b) => a - b);
  const clusterEnd = (cluster: number): number => {
    const index = clusterStarts.indexOf(cluster);
    return index >= 0 && index + 1 < clusterStarts.length ? clusterStarts[index + 1] : text.length;
  };

  let i = 0;
  while (i < shaped.glyphs.length) {
    const cluster = shaped.glyphs[i].cluster;
    let j = i;
    let missing = false;
    while (j < shaped.glyphs.length && shaped.glyphs[j].cluster === cluster) {
      if (shaped.glyphs[j].glyph === 0) missing = true;
      j += 1;
    }

    if (missing) {
      // Merge adjacent missing clusters into one fallback segment (keeps shaping context).
      let end = clusterEnd(cluster);
      let k = j;
      while (k < shaped.glyphs.length) {
        const nextCluster = shaped.glyphs[k].cluster;
        let m = k;
        let nextMissing = false;
        while (m < shaped.glyphs.length && shaped.glyphs[m].cluster === nextCluster) {
          if (shaped.glyphs[m].glyph === 0) nextMissing = true;
          m += 1;
        }
        if (!nextMissing) break;
        end = Math.max(end, clusterEnd(nextCluster));
        k = m;
      }
      const start = Math.min(cluster, end);
      x = shapeChain(hb, text.slice(start, end), rest, tracking, out, x);
      i = k;
      continue;
    }

    for (let g = i; g < j; g += 1) {
      const glyph = shaped.glyphs[g];
      out.push({
        font,
        glyph: glyph.glyph,
        x: x + glyph.xOffset * unit,
        y: -glyph.yOffset * unit,
        scale: choice.scale,
      });
      x += glyph.xAdvance * unit;
    }
    x += tracking;
    i = j;
  }
  return x;
}

function measureInk(glyphs: PlacedGlyph[]): { ascent: number; descent: number } {
  let ascent = 0;
  let descent = 0;
  for (const placed of glyphs) {
    const extents = placed.font.font.glyphExtents(placed.glyph);
    if (!extents || extents.height === 0) continue;
    const unit = placed.scale / placed.font.upem;
    const top = extents.yBearing * unit - placed.y;
    const bottom = (extents.yBearing + extents.height) * unit - placed.y;
    ascent = Math.max(ascent, top);
    descent = Math.max(descent, -bottom);
  }
  return { ascent, descent };
}

async function shapeEm(text: string, style: TextStyle): Promise<ShapedEm> {
  const hb = await loadHarfBuzz();
  const glyphs: PlacedGlyph[] = [];
  const fallbackScript: Script = style.family === "display" ? "latin" : "bn";
  let x = 0;
  let trailing = 0;
  for (const run of itemize(text.normalize("NFC"), fallbackScript)) {
    trailing = run.script === "latin" ? (style.tracking ?? 0) : 0;
    x = shapeChain(hb, run.text, faceChain(style, run.script), trailing, glyphs, x);
  }
  // Tracking after the last glyph is not part of the visible width.
  const width = Math.max(0, x - trailing);
  return { glyphs, width, ...measureInk(glyphs) };
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export interface ShapedLine {
  /** `<path>` elements positioned relative to the line origin: left edge, on the baseline. */
  svg: string;
  /** Advance width in px. */
  width: number;
  /** Ink height above the baseline in px. */
  ascent: number;
  /** Ink depth below the baseline in px (≥ 0). */
  descent: number;
  /** Final font size in px (after fitting). */
  size: number;
  /** The text this line draws (after wrapping / ellipsis). */
  text: string;
}

const round = (value: number): number => Math.round(value * 100) / 100;

function toLine(shaped: ShapedEm, size: number, text: string): ShapedLine {
  const parts: string[] = [];
  for (const placed of shaped.glyphs) {
    const d = glyphPath(placed.font, placed.glyph);
    if (!d) continue;
    const s = (size * placed.scale) / placed.font.upem;
    parts.push(
      `<path transform="translate(${round(placed.x * size)} ${round(placed.y * size)}) scale(${s.toFixed(5)} ${(-s).toFixed(5)})" d="${d}"/>`,
    );
  }
  return {
    svg: parts.join(""),
    width: shaped.width * size,
    ascent: shaped.ascent * size,
    descent: shaped.descent * size,
    size,
    text,
  };
}

/** Shape one line of text at `style.size`. */
export async function shapeLine(text: string, style: TextStyle): Promise<ShapedLine> {
  return toLine(await shapeEm(text, style), style.size, text);
}

const ELLIPSIS = "…";

function graphemes(text: string): string[] {
  return Array.from(new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(text), (s) => s.segment);
}

/** Longest prefix of `text` (whole words when possible, else whole graphemes) that fits with an ellipsis. */
async function truncate(text: string, style: TextStyle, maxWidth: number): Promise<ShapedLine> {
  const full = await shapeLine(text, style);
  if (full.width <= maxWidth) return full;

  const words = text.split(/\s+/).filter(Boolean);
  for (let count = words.length - 1; count >= 1; count -= 1) {
    const candidate = `${words.slice(0, count).join(" ").replace(/[\s,.;:—–-]+$/u, "")}${ELLIPSIS}`;
    const line = await shapeLine(candidate, style);
    if (line.width <= maxWidth) return line;
  }
  const clusters = graphemes(words[0] ?? text);
  for (let count = clusters.length - 1; count >= 1; count -= 1) {
    const line = await shapeLine(`${clusters.slice(0, count).join("")}${ELLIPSIS}`, style);
    if (line.width <= maxWidth) return line;
  }
  return shapeLine(ELLIPSIS, style);
}

/**
 * Shape a line at the largest size ≤ `style.size` (and ≥ `minSize`) that fits
 * `maxWidth`. Shaping is size-independent, so this shapes once and scales.
 * If the text does not fit even at `minSize`, it is truncated with an ellipsis.
 */
export async function fitLine(
  text: string,
  style: TextStyle,
  maxWidth: number,
  minSize = style.size * 0.6,
): Promise<ShapedLine> {
  const shaped = await shapeEm(text, style);
  if (shaped.width === 0) return toLine(shaped, style.size, text);
  const fitted = Math.min(style.size, maxWidth / shaped.width);
  if (fitted >= minSize) return toLine(shaped, Math.floor(fitted * 10) / 10, text);
  return truncate(text, { ...style, size: minSize }, maxWidth);
}

/**
 * Greedy word wrap into at most `maxLines` lines no wider than `maxWidth`.
 * The last line is truncated with an ellipsis when text remains.
 */
export async function wrapLines(
  text: string,
  style: TextStyle,
  maxWidth: number,
  maxLines: number,
): Promise<ShapedLine[]> {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: ShapedLine[] = [];
  let index = 0;
  while (index < words.length && lines.length < maxLines) {
    const isLast = lines.length === maxLines - 1;
    if (isLast) {
      lines.push(await truncate(words.slice(index).join(" "), style, maxWidth));
      break;
    }
    let count = 1;
    let best = await shapeLine(words[index], style);
    while (index + count < words.length) {
      const candidate = await shapeLine(words.slice(index, index + count + 1).join(" "), style);
      if (candidate.width > maxWidth) break;
      best = candidate;
      count += 1;
    }
    if (best.width > maxWidth) best = await truncate(best.text, style, maxWidth);
    lines.push(best);
    index += count;
  }
  return lines;
}

/**
 * Split text into two lines at the word boundary that makes the wider line
 * as narrow as possible. Returns `null` for single-word text.
 */
export async function balanceTwoLines(text: string, style: TextStyle): Promise<[ShapedLine, ShapedLine] | null> {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  let best: [ShapedLine, ShapedLine] | null = null;
  for (let split = 1; split < words.length; split += 1) {
    const first = await shapeLine(words.slice(0, split).join(" "), style);
    const second = await shapeLine(words.slice(split).join(" "), style);
    if (!best || Math.max(first.width, second.width) < Math.max(best[0].width, best[1].width)) {
      best = [first, second];
    }
  }
  return best;
}

/** Re-scale an already shaped line to a new font size. */
export function scaleLine(line: ShapedLine, size: number): ShapedLine {
  const ratio = size / line.size;
  return {
    svg: `<g transform="scale(${ratio.toFixed(5)})">${line.svg}</g>`,
    width: line.width * ratio,
    ascent: line.ascent * ratio,
    descent: line.descent * ratio,
    size,
    text: line.text,
  };
}

export type Anchor = "start" | "middle" | "end";

export interface PlaceOptions {
  fill: string;
  anchor?: Anchor;
  opacity?: number;
}

/** Position a shaped line with its baseline at `y`. `x` is the left edge, centre or right edge per `anchor`. */
export function placeLine(line: ShapedLine, x: number, y: number, options: PlaceOptions): string {
  if (!line.svg) return "";
  const anchor = options.anchor ?? "start";
  const left = anchor === "middle" ? x - line.width / 2 : anchor === "end" ? x - line.width : x;
  const opacity = options.opacity !== undefined && options.opacity < 1 ? ` fill-opacity="${options.opacity}"` : "";
  return `<g transform="translate(${round(left)} ${round(y)})" fill="${options.fill}"${opacity}>${line.svg}</g>`;
}
