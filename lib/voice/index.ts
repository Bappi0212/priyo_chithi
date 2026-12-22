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
 */

export type { SrtCue, VoiceAlignment, VoiceAlignmentStats, VoiceSegment } from "./types";
export { parseSrt } from "./srt";
export { alignVoice, buildVoiceAlignment, findActiveSegment, letterBlocks } from "./align";
