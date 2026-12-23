/**
 * Letter ↔ subtitle alignment for narrated birthday wish letters.
 *
 * The narrator reads the letter, but the subtitles (SRT) never match it
 * character for character: punctuation differs, sentences are re-cut, words
 * are spelled differently (পরী/পরি, লুকাব/লুকাবো), written in English
 * (ইনস্টাগ্রামের/Instagramের) or joined differently (চুপ করে ছিলাম /
 * চুপ করেছিলাম). This module pairs the words of the displayed letter with
 * the spoken words, times every letter word, and cuts the letter into
 * phrases that are highlighted while they are spoken.
 *
 * Every displayed character comes from the letter blocks; the subtitles only
 * provide timing. Pure, deterministic and dependency-free: the server render
 * and the hydrating client compute identical results.
 */

import { splitParagraphs } from "../utils";
import { parseSrt } from "./srt";
import type { SrtCue, VoiceAlignment, VoiceAlignmentStats, VoiceSegment } from "./types";

/* ------------------------------------------------------------------ *
 * Tunables
 * ------------------------------------------------------------------ */

/**
 * Alignment scores: Needleman–Wunsch with join/split moves and free leading
 * and trailing gaps on both sides (a path may start and end at any cell).
 */
const SCORE_EXACT = 3;
const SCORE_FUZZY_SCALE = 2; // × similarity
const SCORE_SUBSTITUTION = -1;
const SCORE_GAP = -1.2;
const SCORE_JOIN = 3;
/** Minimum similarity for a fuzzy pair / for a joined or split pair. */
const FUZZY_MIN = 0.75;
const JOIN_MIN = 0.85;
/**
 * Cells the band may widen to for lopsided lengths (see `alignWords`): ample
 * for real narrations (for a 1,000-word letter it still covers a length
 * difference of ~700 words), and the work never exceeds the larger of this
 * and the base band, however lopsided the input.
 */
const WIDE_BAND_CELLS = 1_500_000;

/**
 * Pause (seconds) the narrator makes after a word, by the punctuation that
 * follows it in the cue. Sentence and comma pauses were tuned against silences
 * detected in decoded narration (see scripts/voice-report.mjs --pauses): the
 * results are flat between 0.28–0.34 s and 0.18–0.22 s, so these sit in the
 * middle of that plateau rather than on one file's optimum. Ellipsis and dash
 * pauses are untuned estimates (subtitle tools rarely keep those marks).
 */
const PAUSE_SENTENCE = 0.32;
const PAUSE_ELLIPSIS = 0.35;
const PAUSE_DASH = 0.25;
const PAUSE_COMMA = 0.2;
/** Pauses never take more than this share of a cue. */
const PAUSE_MAX_SHARE = 0.35;
/**
 * A cue's trailing pause (after its last word) lies inside the cue only when
 * the next cue starts where this one ends: subtitle tools stretch a cue up to
 * the next spoken word. A cue followed by a gap (or the last cue) ends with
 * its speech.
 */
const CONTIGUOUS_CUES = 0.1;
/**
 * A word that follows a pause lights up this share of the pause early, so a
 * new phrase appears as the narrator breathes rather than after the first
 * syllable.
 */
const PAUSE_LEAD_IN = 0.5;

/** Phrase sizes (words). */
const PHRASE_TARGET_MAX = 10;
const PHRASE_HARD_MAX = 14;
const PHRASE_MIN = 3;
/** A one-word sentence lit at least this long stands alone (a dramatic beat). */
const BEAT_MIN_SECONDS = 0.5;
/** Minimum spacing between segment starts, and minimum segment length. */
const MIN_STEP = 0.05;
/** Shortest share of time an interpolated letter-only word may get. */
const MIN_INTERPOLATED_WORD = 0.08;
/** `findActiveSegment`: the last phrase stays lit this long after it ends. */
const TAIL_HOLD = 0.8;

/* ------------------------------------------------------------------ *
 * Words
 * ------------------------------------------------------------------ */

/** Letters, marks and digits; ZWNJ/ZWJ only inside a word. */
const WORD = /[\p{L}\p{M}\p{N}]+(?:[\u200C\u200D]+[\p{L}\p{M}\p{N}]+)*/gu;
/** Code points with no duration of their own (virama, nukta, candrabindu, ZWNJ, ZWJ). */
const SILENT_MARKS = /[\u09CD\u09BC\u0981\u200C\u200D]/gu;

const SENTENCE_END = /[।?!॥]/;
const ELLIPSIS = /…|\.\.+/;
const DASH = /[—–]/;

interface LetterWord {
  block: number;
  from: number;
  to: number;
  /** Normalised-word id. */
  id: number;
  weight: number;
  start: number;
  end: number;
}

interface SpokenWord {
  cue: number;
  text: string;
  id: number;
  weight: number;
  /** Pause after the word (seconds, before the per-cue cap). */
  pause: number;
  start: number;
  end: number;
}

const BN_DIGIT_ZERO = 0x09e6;

/**
 * Comparison form of a word (the displayed text never changes): NFC, lower
 * case, no candrabindu/ZWNJ/ZWJ, ড়/ঢ়/য় decomposed, long vowels shortened,
 * ণ→ন, ষ/স→শ, Bengali digits → ASCII, and a final ো or ্ dropped when at
 * least three code points remain.
 */
export function normalizeWord(word: string): string {
  let out = word
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u0981\u200C\u200D]/g, "")
    .replace(/\u09DC/g, "\u09A1\u09BC")
    .replace(/\u09DD/g, "\u09A2\u09BC")
    .replace(/\u09DF/g, "\u09AF\u09BC")
    .replace(/\u09C0/g, "\u09BF")
    .replace(/\u09C2/g, "\u09C1")
    .replace(/\u0988/g, "\u0987")
    .replace(/\u098A/g, "\u0989")
    .replace(/\u09A3/g, "\u09A8")
    .replace(/[\u09B7\u09B8]/g, "\u09B6")
    .replace(/[\u09E6-\u09EF]/g, (digit) =>
      String.fromCharCode(48 + digit.charCodeAt(0) - BN_DIGIT_ZERO),
    );
  const points = Array.from(out);
  const last = points[points.length - 1];
  if ((last === "\u09CB" || last === "\u09CD") && points.length - 1 >= 3) {
    out = points.slice(0, -1).join("");
  }
  return out;
}

/** Duration weight of a word: its code points minus the silent marks (≥ 1). */
function speechWeight(word: string): number {
  return Math.max(1, Array.from(word.replace(SILENT_MARKS, "")).length);
}

/** Pause class of the punctuation between two spoken words. */
function pauseAfter(punctuation: string): number {
  if (!punctuation) return 0;
  const withoutEllipses = punctuation.replace(/…|\.\.+/g, "");
  if (SENTENCE_END.test(punctuation) || withoutEllipses.includes(".")) return PAUSE_SENTENCE;
  if (ELLIPSIS.test(punctuation)) return PAUSE_ELLIPSIS;
  if (DASH.test(punctuation)) return PAUSE_DASH;
  if (/[,;:،]/.test(punctuation)) return PAUSE_COMMA;
  return 0;
}

/** Interns normalised words as integer ids with their code points. */
class WordTable {
  private readonly ids = new Map<string, number>();
  private readonly normalised = new Map<string, number>();
  /** Code points of each normalised word. */
  readonly points: Int32Array[] = [];
  /** 32-bucket set of each word's code points (a cheap edit-distance bound). */
  readonly masks: number[] = [];

  idOf(word: string): number {
    const known = this.normalised.get(word);
    if (known !== undefined) return known;
    const norm = normalizeWord(word);
    let id = this.ids.get(norm);
    if (id === undefined) {
      id = this.points.length;
      const points = Int32Array.from(Array.from(norm), (ch) => ch.codePointAt(0) ?? 0);
      let mask = 0;
      for (const point of points) mask |= 1 << (Math.imul(point, 0x9e3779b1) >>> 27);
      this.ids.set(norm, id);
      this.points.push(points);
      this.masks.push(mask);
    }
    this.normalised.set(word, id);
    return id;
  }
}

/* ------------------------------------------------------------------ *
 * Similarity
 * ------------------------------------------------------------------ */

/**
 * Levenshtein distance between `a[0..aLen)` and `b[0..bLen)` when it is at
 * most `limit`, otherwise `limit + 1`.
 */
function boundedLevenshtein(
  a: Int32Array,
  aLen: number,
  b: Int32Array,
  bLen: number,
  limit: number,
  row: Int32Array,
): number {
  if (Math.abs(aLen - bLen) > limit) return limit + 1;
  for (let j = 0; j <= bLen; j++) row[j] = j;
  for (let i = 1; i <= aLen; i++) {
    let diagonal = row[0];
    row[0] = i;
    let rowMin = i;
    const ai = a[i - 1];
    for (let j = 1; j <= bLen; j++) {
      const above = row[j];
      let value = diagonal + (ai === b[j - 1] ? 0 : 1);
      if (above + 1 < value) value = above + 1;
      if (row[j - 1] + 1 < value) value = row[j - 1] + 1;
      row[j] = value;
      diagonal = above;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > limit) return limit + 1;
  }
  return row[bLen] <= limit ? row[bLen] : limit + 1;
}

/** Set bits in a 32-bit integer. */
function popcount(value: number): number {
  let v = value - ((value >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24) & 0xff;
}

/**
 * Lower bound of the edit distance from the code-point sets: every bucket
 * present on one side only needs at least one edit (an edit fixes at most one
 * missing bucket on each side).
 */
function maskDistance(a: number, b: number): number {
  return Math.max(popcount(a & ~b), popcount(b & ~a));
}

/* ------------------------------------------------------------------ *
 * Alignment
 * ------------------------------------------------------------------ */

const MOVE_STOP = 0;
const MOVE_PAIR = 1;
const MOVE_LETTER_ONLY = 2;
const MOVE_SPOKEN_ONLY = 3;
const MOVE_JOIN = 4; // two letter words ↔ one spoken word
const MOVE_SPLIT = 5; // one letter word ↔ two spoken words

export type VoicePairKind = "exact" | "fuzzy" | "substituted" | "joined" | "split";

/** One alignment step, for diagnostics. */
export interface VoicePair {
  kind: VoicePairKind;
  /** Letter word indices (one, or two for "joined"). */
  letter: number[];
  /** Spoken word indices (one, or two for "split"). */
  spoken: number[];
}

/** How a letter word was matched (the `VoiceAlignmentStats` bucket it counts in). */
export type VoiceWordKind = "exact" | "fuzzy" | "substituted" | "letterOnly" | "unnarrated";

interface AlignmentPath {
  pairs: VoicePair[];
  letterKind: VoiceWordKind[];
  spokenMatched: Uint8Array;
}

function alignWords(letter: LetterWord[], spoken: SpokenWord[], table: WordTable): AlignmentPath {
  const n = letter.length;
  const m = spoken.length;
  const { points, masks } = table;
  const lId = Int32Array.from(letter, (word) => word.id);
  const sId = Int32Array.from(spoken, (word) => word.id);

  // Similarity memo over distinct letter ids × distinct spoken ids.
  const letterLocal = new Map<number, number>();
  const spokenLocal = new Map<number, number>();
  const lLocal = new Int32Array(n);
  const sLocal = new Int32Array(m);
  for (let i = 0; i < n; i++) {
    let local = letterLocal.get(lId[i]);
    if (local === undefined) letterLocal.set(lId[i], (local = letterLocal.size));
    lLocal[i] = local;
  }
  for (let j = 0; j < m; j++) {
    let local = spokenLocal.get(sId[j]);
    if (local === undefined) spokenLocal.set(sId[j], (local = spokenLocal.size));
    sLocal[j] = local;
  }
  const spokenDistinct = spokenLocal.size;
  const memo = new Float32Array(letterLocal.size * spokenDistinct).fill(-1);

  let longest = 1;
  for (const word of points) longest = Math.max(longest, word.length);
  const row = new Int32Array(2 * longest + 2);
  const joined = new Int32Array(2 * longest);

  /** Similarity of letter id `a` and spoken id `b` (memo slot `key`), or 0 below `FUZZY_MIN`. */
  const computeSimilarity = (a: number, b: number, key: number): number => {
    let value = 0;
    if (a === b) value = 1;
    else {
      const pa = points[a];
      const pb = points[b];
      const maxLen = Math.max(pa.length, pb.length);
      const limit = Math.floor(maxLen * (1 - FUZZY_MIN) + 1e-9);
      if (Math.abs(pa.length - pb.length) <= limit && maskDistance(masks[a], masks[b]) <= limit) {
        const distance = boundedLevenshtein(pa, pa.length, pb, pb.length, limit, row);
        if (distance <= limit) value = 1 - distance / maxLen;
      }
    }
    memo[key] = value;
    return value;
  };
  const similarity = (i: number, j: number): number => {
    const key = lLocal[i] * spokenDistinct + sLocal[j];
    const cached = memo[key];
    return cached >= 0 ? cached : computeSimilarity(lId[i], sId[j], key);
  };

  /**
   * `true` when word `first` + word `second` is similar enough to word
   * `target` (ids). Callers check the lengths first (`lengthsMayJoin`).
   */
  const concatenationMatches = (first: number, second: number, target: number): boolean => {
    const a = points[first];
    const b = points[second];
    const t = points[target];
    const len = a.length + b.length;
    const limit = Math.floor(Math.max(len, t.length) * (1 - JOIN_MIN) + 1e-9);
    if (maskDistance(masks[first] | masks[second], masks[target]) > limit) return false;
    joined.set(a, 0);
    joined.set(b, a.length);
    return boundedLevenshtein(joined, len, t, t.length, limit, row) <= limit;
  };
  const lLen = Int32Array.from(lId, (id) => points[id].length);
  const sLen = Int32Array.from(sId, (id) => points[id].length);
  /** Cheap pre-check: lengths `joinedLen` and `targetLen` within the `JOIN_MIN` edit budget. */
  const lengthsMayJoin = (joinedLen: number, targetLen: number): boolean =>
    Math.abs(joinedLen - targetLen) <= Math.floor(Math.max(joinedLen, targetLen) * (1 - JOIN_MIN) + 1e-9);

  // Diagonal band: the narration follows the letter, so the path stays near
  // j ≈ i·m/n. ±25% of the longer side (at least ±32 words) leaves room for a
  // skipped salutation, an added intro or a re-read passage. Widened to the
  // length difference (+32), any contiguous stretch of the longer text stays
  // reachable — a narration of only part of the letter, or a letter
  // shortened after the recording — within a cell budget, so absurdly
  // lopsided inputs cost no more than the base band.
  const baseBand = Math.max(32, Math.ceil(Math.max(n, m) * 0.25));
  const wideBand = Math.min(Math.abs(n - m) + 32, Math.floor(WIDE_BAND_CELLS / (2 * n)));
  const band = Math.max(baseBand, wideBand);

  const width = m + 1;
  const moves = new Uint8Array((n + 1) * width);
  let twoBack = new Float64Array(width);
  let oneBack = new Float64Array(width); // row 0
  let current = new Float64Array(width);
  let bestScore = 0;
  let bestI = 0;
  let bestJ = 0;

  for (let i = 1; i <= n; i++) {
    const center = (i * m) / n;
    const lo = Math.max(1, Math.floor(center) - band);
    const hi = Math.min(m, Math.ceil(center) + band);
    current.fill(Number.NEGATIVE_INFINITY);
    current[0] = 0;
    const rowBase = i * width;
    const letterKey = lLocal[i - 1] * spokenDistinct;
    const letterId = lId[i - 1];
    const letterLen = lLen[i - 1];
    const pairLen = i >= 2 ? lLen[i - 2] + letterLen : -1;
    for (let j = lo; j <= hi; j++) {
      const key = letterKey + sLocal[j - 1];
      let sim = memo[key];
      if (sim < 0) sim = computeSimilarity(letterId, sId[j - 1], key);
      let best =
        oneBack[j - 1] +
        (sim === 1 ? SCORE_EXACT : sim > 0 ? SCORE_FUZZY_SCALE * sim : SCORE_SUBSTITUTION);
      let move = MOVE_PAIR;
      if (sim < 1) {
        if (
          pairLen > 0 &&
          twoBack[j - 1] + SCORE_JOIN > best &&
          lengthsMayJoin(pairLen, sLen[j - 1]) &&
          concatenationMatches(lId[i - 2], letterId, sId[j - 1])
        ) {
          best = twoBack[j - 1] + SCORE_JOIN;
          move = MOVE_JOIN;
        }
        if (
          j >= 2 &&
          oneBack[j - 2] + SCORE_JOIN > best &&
          lengthsMayJoin(sLen[j - 2] + sLen[j - 1], letterLen) &&
          concatenationMatches(sId[j - 2], sId[j - 1], letterId)
        ) {
          best = oneBack[j - 2] + SCORE_JOIN;
          move = MOVE_SPLIT;
        }
      }
      const letterGap = oneBack[j] + SCORE_GAP;
      if (letterGap > best) {
        best = letterGap;
        move = MOVE_LETTER_ONLY;
      }
      const spokenGap = current[j - 1] + SCORE_GAP;
      if (spokenGap > best) {
        best = spokenGap;
        move = MOVE_SPOKEN_ONLY;
      }
      // Free leading gaps on both sides: a path may start at any cell, so an
      // unnarrated salutation and an added intro cost nothing together.
      if (best <= 0) {
        best = 0;
        move = MOVE_STOP;
      }
      current[j] = best;
      moves[rowBase + j] = move;
      // Free trailing gaps on both sides: the path may end at any cell.
      if (best > bestScore) {
        bestScore = best;
        bestI = i;
        bestJ = j;
      }
    }
    const recycled = twoBack;
    twoBack = oneBack;
    oneBack = current;
    current = recycled;
  }

  const letterKind: VoiceWordKind[] = new Array<VoiceWordKind>(n).fill("unnarrated");
  const spokenMatched = new Uint8Array(m);
  const pairs: VoicePair[] = [];
  let i = bestI;
  let j = bestJ;
  let firstPaired = -1;
  let lastPaired = -1;
  const markPaired = (index: number, kind: VoiceWordKind) => {
    letterKind[index] = kind;
    if (lastPaired < 0) lastPaired = index;
    firstPaired = index;
  };
  while (i > 0 && j > 0) {
    const move = moves[i * width + j];
    if (move === MOVE_STOP) break;
    if (move === MOVE_PAIR) {
      const sim = similarity(i - 1, j - 1);
      const kind: VoicePairKind = sim === 1 ? "exact" : sim > 0 ? "fuzzy" : "substituted";
      markPaired(i - 1, kind);
      spokenMatched[j - 1] = 1;
      pairs.push({ kind, letter: [i - 1], spoken: [j - 1] });
      i -= 1;
      j -= 1;
    } else if (move === MOVE_JOIN) {
      markPaired(i - 1, "fuzzy");
      markPaired(i - 2, "fuzzy");
      spokenMatched[j - 1] = 1;
      pairs.push({ kind: "joined", letter: [i - 2, i - 1], spoken: [j - 1] });
      i -= 2;
      j -= 1;
    } else if (move === MOVE_SPLIT) {
      markPaired(i - 1, "fuzzy");
      spokenMatched[j - 1] = 1;
      spokenMatched[j - 2] = 1;
      pairs.push({ kind: "split", letter: [i - 1], spoken: [j - 2, j - 1] });
      i -= 1;
      j -= 2;
    } else if (move === MOVE_LETTER_ONLY) {
      i -= 1;
    } else {
      j -= 1;
    }
  }
  pairs.reverse();
  if (firstPaired >= 0) {
    for (let k = firstPaired; k <= lastPaired; k++) {
      if (letterKind[k] === "unnarrated") letterKind[k] = "letterOnly";
    }
  }
  return { pairs, letterKind, spokenMatched };
}

/* ------------------------------------------------------------------ *
 * Timing
 * ------------------------------------------------------------------ */

/** Times every spoken word inside its cue: speech by weight, plus pauses. */
function timeSpokenWords(spoken: SpokenWord[], cues: SrtCue[]): void {
  let k = 0;
  let previous: { end: number; pause: number } | null = null;
  while (k < spoken.length) {
    const cueIndex = spoken[k].cue;
    let last = k;
    while (last + 1 < spoken.length && spoken[last + 1].cue === cueIndex) last++;
    const cue = cues[cueIndex];
    const next = cues[cueIndex + 1];
    const duration = cue.end - cue.start;
    const trailingPause = next !== undefined && next.start - cue.end < CONTIGUOUS_CUES;

    let weights = 0;
    let pauses = 0;
    for (let w = k; w <= last; w++) {
      weights += spoken[w].weight;
      if (w < last || trailingPause) pauses += spoken[w].pause;
    }
    const pauseScale = pauses > duration * PAUSE_MAX_SHARE ? (duration * PAUSE_MAX_SHARE) / pauses : 1;
    const speech = duration - pauses * pauseScale;

    let t = cue.start;
    for (let w = k; w <= last; w++) {
      const word = spoken[w];
      const length = (speech * word.weight) / weights;
      const pause = w < last || trailingPause ? word.pause * pauseScale : 0;
      // Lead-in: a word after a pause lights up during the pause.
      const lead = previous ? Math.min(previous.pause * PAUSE_LEAD_IN, Math.max(0, t - previous.end)) : 0;
      word.start = t - lead;
      word.end = t + length;
      previous = { end: word.end, pause };
      t = word.end + pause;
    }
    k = last + 1;
  }
}

/**
 * Subtitles without any punctuation (common in speech-recognition output)
 * give no pause hints. Then each paired spoken word takes the pause implied by
 * the punctuation after its letter partner.
 */
function borrowLetterPauses(blocks: string[], letter: LetterWord[], spoken: SpokenWord[], path: AlignmentPath): void {
  for (const pair of path.pairs) {
    const index = pair.letter[pair.letter.length - 1];
    const word = letter[index];
    const next = letter[index + 1];
    const after = blocks[word.block].slice(word.to, next && next.block === word.block ? next.from : undefined);
    // The end of a paragraph is a sentence end even without a mark.
    const pause = pauseAfter(after) || (next && next.block === word.block ? 0 : PAUSE_SENTENCE);
    spoken[pair.spoken[pair.spoken.length - 1]].pause = pause;
  }
}

/** Gives letter words the time of their spoken partners, then interpolates the rest. */
function timeLetterWords(letter: LetterWord[], spoken: SpokenWord[], path: AlignmentPath): void {
  for (const pair of path.pairs) {
    if (pair.kind === "joined") {
      const [a, b] = pair.letter.map((index) => letter[index]);
      const span = spoken[pair.spoken[0]];
      const split = span.start + ((span.end - span.start) * a.weight) / (a.weight + b.weight);
      a.start = span.start;
      a.end = split;
      b.start = split;
      b.end = span.end;
    } else if (pair.kind === "split") {
      const word = letter[pair.letter[0]];
      word.start = spoken[pair.spoken[0]].start;
      word.end = spoken[pair.spoken[1]].end;
    } else {
      const word = letter[pair.letter[0]];
      const span = spoken[pair.spoken[0]];
      word.start = span.start;
      word.end = span.end;
    }
  }

  // Letter-only words between two timed words: interpolate by weight.
  let previous = -1;
  for (let k = 0; k < letter.length; k++) {
    if (Number.isNaN(letter[k].start)) continue;
    if (previous >= 0 && k - previous > 1) {
      const before = letter[previous];
      const after = letter[k];
      let gapWeight = 0;
      for (let g = previous + 1; g < k; g++) gapWeight += letter[g].weight;
      let from = before.end;
      let to = after.start;
      if (to - from < MIN_INTERPOLATED_WORD * (k - previous - 1)) {
        // No room between the neighbours: share their combined span by weight.
        const total = before.weight + gapWeight + after.weight;
        const span = after.end - before.start;
        from = before.start + (span * before.weight) / total;
        to = after.end - (span * after.weight) / total;
        before.end = from;
        after.start = to;
      }
      let t = from;
      for (let g = previous + 1; g < k; g++) {
        const length = ((to - from) * letter[g].weight) / gapWeight;
        letter[g].start = t;
        letter[g].end = t + length;
        t += length;
      }
    }
    previous = k;
  }
}

/* ------------------------------------------------------------------ *
 * Phrases
 * ------------------------------------------------------------------ */

/** Break strength of the text between two words. */
const BREAK_NONE = 0;
const BREAK_COMMA = 1;
const BREAK_CLAUSE = 2; // ; — – …
const BREAK_SENTENCE = 3;

const OPENERS = new Set(["‘", "“", "(", "[", "«"]);

interface Gap {
  /** End (exclusive) of the previous word plus its attached punctuation. */
  trailEnd: number;
  /** Start of the next word including its opening quote / leading ellipsis. */
  leadStart: number;
  strength: number;
}

function breakStrength(text: string): number {
  if (!text) return BREAK_NONE;
  const withoutEllipses = text.replace(/…|\.\.+/g, "");
  if (SENTENCE_END.test(text)) return BREAK_SENTENCE;
  // A lone "." ends a sentence only before whitespace (not "3.5").
  if (/\.(?:\s|$)/.test(withoutEllipses)) return BREAK_SENTENCE;
  if (/[;—–]/.test(text) || ELLIPSIS.test(text)) return BREAK_CLAUSE;
  if (text.includes(",")) return BREAK_COMMA;
  return BREAK_NONE;
}

/**
 * Splits the text between two words: closing punctuation stays with the
 * previous word, an opening quote/bracket or a leading ellipsis goes with the
 * next one, and the whitespace between them belongs to neither.
 */
function splitGap(text: string, gapStart: number): Gap {
  let cut = text.length;
  for (let c = 0; c < text.length; c++) {
    const ch = text[c];
    const afterSpace = c > 0 && /\s/.test(text[c - 1]);
    if (
      OPENERS.has(ch) ||
      (ch === '"' && afterSpace) ||
      (afterSpace && (ch === "…" || text.startsWith("..", c)))
    ) {
      cut = c;
      break;
    }
  }
  const trail = text.slice(0, cut).replace(/\s+$/u, "");
  const lead = text.slice(cut).replace(/^\s+/u, "");
  return {
    trailEnd: gapStart + trail.length,
    leadStart: gapStart + text.length - lead.length,
    strength: breakStrength(text),
  };
}

/** A run of words `[first, last]` (indices into the block's words). */
interface Phrase {
  first: number;
  last: number;
  /** A complete sentence on its own. */
  sentence: boolean;
}

/**
 * Words that open a clause ("and", "or", "but", "so", "if", "because" …):
 * an unpunctuated split prefers to start the next phrase with one of them.
 */
const CLAUSE_OPENERS = new Set(
  ["আর", "এবং", "ও", "বা", "অথবা", "কিংবা", "কিন্তু", "তবে", "তবু", "তাই", "যদি", "কারণ", "অথচ", "নয়তো", "যে"].map(
    (word) => word.normalize("NFC"),
  ),
);

/** Best clause break in `[first, last)` leaving at least `min` words on each side, or -1. */
function bestBreak(first: number, last: number, gaps: Gap[], min: number): number {
  const middle = (last - first + 1) / 2;
  let best = -1;
  let bestCost = Infinity;
  for (let g = first; g < last; g++) {
    const strength = gaps[g].strength;
    if (strength === BREAK_NONE) continue;
    const left = g - first + 1;
    if (left < min || last - g < min) continue;
    // Nearest the middle; a dash, semicolon or ellipsis beats a comma by a word.
    const cost = Math.abs(left - middle) - (strength >= BREAK_CLAUSE ? 1 : 0);
    if (cost < bestCost) {
      bestCost = cost;
      best = g;
    }
  }
  return best;
}

/**
 * Cuts a sentence (words `[first, last]`) into phrases of at most
 * `PHRASE_TARGET_MAX` words at the clause break nearest the middle. A longer
 * run with no usable break is kept whole up to `PHRASE_HARD_MAX` words, then
 * split near the middle — before a clause-opening word when there is one.
 */
function splitSentence(
  first: number,
  last: number,
  gaps: Gap[],
  opensClause: boolean[],
  out: Phrase[],
  whole: boolean,
): void {
  const count = last - first + 1;
  if (count > PHRASE_TARGET_MAX) {
    let cut = bestBreak(first, last, gaps, PHRASE_MIN);
    if (cut < 0 && count > PHRASE_HARD_MAX) cut = bestBreak(first, last, gaps, 2);
    if (cut < 0 && count > PHRASE_HARD_MAX) {
      const middle = first + Math.floor(count / 2) - 1;
      cut = middle;
      for (let offset = 0; offset <= 2; offset++) {
        if (opensClause[middle + offset + 1] && middle + offset < last) {
          cut = middle + offset;
          break;
        }
        if (offset > 0 && opensClause[middle - offset + 1] && middle - offset >= first) {
          cut = middle - offset;
          break;
        }
      }
    }
    if (cut >= 0) {
      splitSentence(first, cut, gaps, opensClause, out, false);
      splitSentence(cut + 1, last, gaps, opensClause, out, false);
      return;
    }
  }
  out.push({ first, last, sentence: whole });
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

/**
 * The exact strings the letter renders: the salutation, then one string per
 * paragraph. The renderer and `alignVoice` must both use this.
 */
export function letterBlocks(title: string | null | undefined, body: string | null | undefined): string[] {
  return [(title ?? "").trim(), ...splitParagraphs(body)];
}

/** Full alignment result with per-word details, for diagnostics and reports. */
export interface VoiceAlignmentDetail extends VoiceAlignment {
  letterWords: Array<{ block: number; from: number; to: number; text: string; kind: VoiceWordKind; start: number; end: number }>;
  spokenWords: Array<{ cue: number; text: string; matched: boolean; start: number; end: number }>;
  pairs: VoicePair[];
}

const round = (seconds: number) => Math.round(seconds * 1000) / 1000;

/**
 * Like `alignVoice`, plus the per-word timing and the list of word pairs —
 * for the admin studio's diagnostics and `scripts/voice-report.mjs`.
 */
export function inspectVoiceAlignment(blocks: string[], cues: SrtCue[]): VoiceAlignmentDetail {
  const table = new WordTable();

  const letter: LetterWord[] = [];
  blocks.forEach((text, block) => {
    for (const match of text.matchAll(WORD)) {
      const from = match.index ?? 0;
      letter.push({
        block,
        from,
        to: from + match[0].length,
        id: table.idOf(match[0]),
        weight: speechWeight(match[0]),
        start: Number.NaN,
        end: Number.NaN,
      });
    }
  });

  const spoken: SpokenWord[] = [];
  cues.forEach((cue, index) => {
    const matches = [...cue.text.matchAll(WORD)];
    matches.forEach((match, k) => {
      const end = (match.index ?? 0) + match[0].length;
      const nextStart = k + 1 < matches.length ? (matches[k + 1].index ?? end) : cue.text.length;
      spoken.push({
        cue: index,
        text: match[0],
        id: table.idOf(match[0]),
        weight: speechWeight(match[0]),
        pause: pauseAfter(cue.text.slice(end, nextStart)),
        start: Number.NaN,
        end: Number.NaN,
      });
    });
  });

  const path = alignWords(letter, spoken, table);
  if (!spoken.some((word) => word.pause > 0)) borrowLetterPauses(blocks, letter, spoken, path);
  timeSpokenWords(spoken, cues);
  timeLetterWords(letter, spoken, path);

  /** Start of the first timed letter word after `index`, else `fallback`. */
  const nextTimedStart = (index: number, fallback: number): number => {
    for (let k = index + 1; k < letter.length; k++) {
      if (!Number.isNaN(letter[k].start)) return letter[k].start;
    }
    return fallback;
  };

  const segments: VoiceSegment[] = [];
  let wordOffset = 0;
  blocks.forEach((text, block) => {
    let count = 0;
    while (wordOffset + count < letter.length && letter[wordOffset + count].block === block) count++;
    const words = letter.slice(wordOffset, wordOffset + count);
    const base = wordOffset;
    wordOffset += count;
    if (count === 0) return;

    // Attached punctuation around every word, and the break after it.
    const gaps: Gap[] = [];
    for (let k = 0; k < count - 1; k++) {
      gaps.push(splitGap(text.slice(words[k].to, words[k + 1].from), words[k].to));
    }
    const tail = text.slice(words[count - 1].to).replace(/\s+$/u, "");
    gaps.push({ trailEnd: words[count - 1].to + tail.length, leadStart: text.length, strength: BREAK_SENTENCE });
    const head = text.slice(0, words[0].from);
    const blockLead = words[0].from - head.replace(/^\s+/u, "").length;

    // Sentences → phrases.
    const opensClause = words.map((word) => CLAUSE_OPENERS.has(text.slice(word.from, word.to).normalize("NFC")));
    const phrases: Phrase[] = [];
    let sentenceStart = 0;
    for (let k = 0; k < count; k++) {
      if (gaps[k].strength === BREAK_SENTENCE) {
        splitSentence(sentenceStart, k, gaps, opensClause, phrases, true);
        sentenceStart = k + 1;
      }
    }

    // A one-word sentence joins a neighbour unless it is a held beat.
    for (let p = 0; p < phrases.length; p++) {
      const phrase = phrases[p];
      if (!phrase.sentence || phrase.first !== phrase.last) continue;
      const word = words[phrase.first];
      if (Number.isNaN(word.start)) continue;
      if (nextTimedStart(base + phrase.last, word.end) - word.start >= BEAT_MIN_SECONDS) continue;
      const before = phrases[p - 1];
      const after = phrases[p + 1];
      const size = (other: Phrase | undefined) =>
        other && other.last - other.first + 2 <= PHRASE_HARD_MAX ? other.last - other.first + 1 : Infinity;
      if (size(before) === Infinity && size(after) === Infinity) continue;
      if (size(after) <= size(before)) {
        after.first = phrase.first;
        after.sentence = false;
      } else {
        before.last = phrase.last;
        before.sentence = false;
      }
      phrases.splice(p, 1);
      p -= 1;
    }

    for (const phrase of phrases) {
      let start = Number.NaN;
      let end = Number.NaN;
      for (let k = phrase.first; k <= phrase.last; k++) {
        if (Number.isNaN(words[k].start)) continue;
        if (Number.isNaN(start)) start = words[k].start;
        end = words[k].end;
      }
      if (Number.isNaN(start)) continue;
      segments.push({
        id: segments.length,
        block,
        from: phrase.first === 0 ? blockLead : gaps[phrase.first - 1].leadStart,
        to: gaps[phrase.last].trailEnd,
        start,
        end,
      });
    }
  });

  // Monotonic starts, positive lengths, millisecond precision.
  let previousStart = -Infinity;
  for (const segment of segments) {
    let start = round(segment.start);
    if (start < previousStart + MIN_STEP) start = round(previousStart + MIN_STEP);
    segment.start = start;
    segment.end = Math.max(round(segment.end), round(start + MIN_STEP));
    previousStart = start;
  }

  let duration = 0;
  for (const cue of cues) duration = Math.max(duration, cue.end);

  const stats: VoiceAlignmentStats = {
    letterWords: letter.length,
    srtWords: spoken.length,
    exact: 0,
    fuzzy: 0,
    substituted: 0,
    letterOnly: 0,
    srtOnly: 0,
    srtMatched: 0,
    unnarrated: 0,
    coverage: 0,
    matchRatio: 0,
    srtMatchRatio: 0,
  };
  let timedInside = 0;
  for (let k = 0; k < letter.length; k++) {
    const kind = path.letterKind[k];
    stats[kind] += 1;
    if (kind !== "unnarrated" && !Number.isNaN(letter[k].start)) timedInside += 1;
  }
  for (let j = 0; j < spoken.length; j++) if (!path.spokenMatched[j]) stats.srtOnly += 1;
  for (const pair of path.pairs) if (pair.kind !== "substituted") stats.srtMatched += pair.spoken.length;
  const inside = letter.length - stats.unnarrated;
  stats.coverage = inside > 0 ? round(timedInside / inside) : 0;
  stats.matchRatio = letter.length > 0 ? round((stats.exact + stats.fuzzy) / letter.length) : 0;
  stats.srtMatchRatio = spoken.length > 0 ? round(stats.srtMatched / spoken.length) : 0;

  return {
    segments,
    duration: round(duration),
    stats,
    pairs: path.pairs,
    letterWords: letter.map((word, k) => ({
      block: word.block,
      from: word.from,
      to: word.to,
      text: blocks[word.block].slice(word.from, word.to),
      kind: path.letterKind[k],
      start: word.start,
      end: word.end,
    })),
    spokenWords: spoken.map((word, j) => ({
      cue: word.cue,
      text: word.text,
      matched: path.spokenMatched[j] === 1,
      start: word.start,
      end: word.end,
    })),
  };
}

/**
 * Align the displayed letter `blocks` (see `letterBlocks`) with subtitle
 * `cues`: timed phrases over the verbatim blocks, plus diagnostics.
 */
export function alignVoice(blocks: string[], cues: SrtCue[]): VoiceAlignment {
  const { segments, duration, stats } = inspectVoiceAlignment(blocks, cues);
  return { segments, duration, stats };
}

/** `alignVoice(letterBlocks(title, body), parseSrt(srt))`, or `null` without a usable cue. */
export function buildVoiceAlignment(
  title: string | null | undefined,
  body: string | null | undefined,
  srt: string | null | undefined,
): VoiceAlignment | null {
  const cues = parseSrt(srt);
  if (cues.length === 0) return null;
  return alignVoice(letterBlocks(title, body), cues);
}

/**
 * Index of the segment being spoken at `time` (seconds): the last one that
 * has started. It stays lit through the pause before the next phrase; the
 * final phrase stays lit until `TAIL_HOLD` after its end. -1 before the first
 * phrase, after the narration, or for an invalid time.
 */
export function findActiveSegment(segments: readonly VoiceSegment[], time: number): number {
  if (!Number.isFinite(time) || segments.length === 0 || time < segments[0].start) return -1;
  let low = 0;
  let high = segments.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (segments[mid].start <= time) low = mid;
    else high = mid - 1;
  }
  if (low === segments.length - 1 && time > segments[low].end + TAIL_HOLD) return -1;
  return low;
}
