/**
 * Voiceover narration: SRT parsing and letter ↔ subtitle alignment.
 *
 * Client-safe and dependency-free. The public API (implemented in
 * `./srt` and `./align`):
 *
 * - `parseSrt(source)`            → `SrtCue[]` (tolerant: BOM, CRLF, missing
 *                                    numbers, `.`/`,` millisecond separators,
 *                                    WebVTT headers, formatting tags).
 * - `letterBlocks(title, body)`   → the exact strings the letter renders:
 *                                    `[title.trim(), ...splitParagraphs(body)]`.
 *                                    The renderer and the aligner must both use it.
 * - `alignVoice(blocks, cues)`    → `VoiceAlignment` (timed phrases over the
 *                                    verbatim blocks, plus stats).
 * - `buildVoiceAlignment(title, body, srt)`
 *                                 → `alignVoice(letterBlocks(…), parseSrt(srt))`,
 *                                    or `null` when the SRT has no usable cue.
 * - `findActiveSegment(segments, time)`
 *                                 → index of the phrase being spoken at `time`,
 *                                    or -1 before the first phrase / once the
 *                                    narration is over.
 *
 * - `judgeVoiceFit(stats)`        → do the subtitles belong to this letter?
 *                                    (`match` / `partial` / `extra` / `weak` /
 *                                    `mismatch`; the page lights phrases unless
 *                                    `mismatch`). Shared by the page and the studio.
 *
 * Diagnostics (admin studio, `scripts/voice-report.mjs`):
 *
 * - `inspectVoiceAlignment(blocks, cues)`
 *                                 → `alignVoice` plus per-word timing and the
 *                                    letter ↔ spoken word pairs.
 * - `normalizeWord(word)`         → the comparison form of a word.
 */

export type { SrtCue, VoiceAlignment, VoiceAlignmentStats, VoiceSegment } from "./types";
export { parseSrt } from "./srt";
export { alignVoice, buildVoiceAlignment, findActiveSegment, letterBlocks } from "./align";
export { judgeVoiceFit, VOICE_FIT_GOOD, VOICE_FIT_MIN, VOICE_FIT_MIN_EVIDENCE } from "./fit";
export type { VoiceFit, VoiceFitKind } from "./fit";
export { inspectVoiceAlignment, normalizeWord } from "./align";
export type { VoiceAlignmentDetail, VoicePair, VoicePairKind, VoiceWordKind } from "./align";
