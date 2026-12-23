/**
 * Voiceover alignment report: how a birthday letter lines up with its SRT.
 *
 *   node scripts/voice-report.mjs [--content scripts/priya-pori/content.json]
 *                                 [--srt public/audio/priya-pori/voice.srt]
 *                                 [--pauses pauses.json] [--runs 50]
 *
 * Prints the alignment stats, every fuzzy / joined / split / substituted word
 * pair, each paragraph's first and last phrase, the full phrase list, and
 * PASS/FAIL checks (no dropped lines, monotonic starts, first/last phrase
 * timing, blocks equal the letter, deterministic output). Exits 1 when a
 * check fails.
 *
 * --pauses takes a JSON file `{ pauses: [{ start, end }] }` (seconds) of
 * silences detected in the decoded audio. The report then measures, for
 * every sentence-ending phrase, how far the next phrase's start lies from
 * the nearest pause midpoint.
 *
 * lib/voice is loaded straight from TypeScript with Node's built-in type
 * stripping (Node 22.18+ or 24+); a resolution hook maps extensionless
 * relative imports and "@/..." to .ts files.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

if (typeof nodeModule.registerHooks !== "function" || !process.features?.typescript) {
  console.error(
    `voice-report needs Node 22.18+ or 24+ (built-in TypeScript support); this is Node ${process.versions.node}.`,
  );
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function resolveTypeScript(base) {
  const candidates = [`${base}.ts`, path.join(base, "index.ts")];
  return candidates.find((file) => existsSync(file) && statSync(file).isFile());
}

nodeModule.registerHooks({
  resolve(specifier, context, nextResolve) {
    const isRelative = specifier.startsWith("./") || specifier.startsWith("../");
    const isAlias = specifier.startsWith("@/");
    if ((isRelative || isAlias) && !path.extname(specifier)) {
      let base;
      if (isAlias) base = path.join(root, specifier.slice(2));
      else if (context.parentURL?.startsWith("file:")) {
        base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      }
      const file = base && resolveTypeScript(base);
      if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file:") && url.endsWith(".ts")) {
      return nextLoad(url, { ...context, format: "module-typescript" });
    }
    return nextLoad(url, context);
  },
});

const { values: args } = parseArgs({
  options: {
    content: { type: "string", default: "scripts/priya-pori/content.json" },
    srt: { type: "string", default: "public/audio/priya-pori/voice.srt" },
    pauses: { type: "string" },
    runs: { type: "string", default: "50" },
    window: { type: "string", default: "0.3" },
  },
});

const voice = await import(pathToFileURL(path.join(root, "lib/voice/index.ts")).href);
const { inspectVoiceAlignment } = await import(pathToFileURL(path.join(root, "lib/voice/align.ts")).href);

const contentFile = path.resolve(root, args.content);
const srtFile = path.resolve(root, args.srt);
const json = JSON.parse(readFileSync(contentFile, "utf8"));
const wish = json.content?.wish ?? json.wish ?? json;
const title = wish.letter_title ?? "";
const body = wish.letter_body ?? "";
const srt = readFileSync(srtFile, "utf8");

const cues = voice.parseSrt(srt);
const blocks = voice.letterBlocks(title, body);
const detail = inspectVoiceAlignment(blocks, cues);
const { segments, stats, duration } = detail;

/* ------------------------------------------------------------------ */

const fmt = (seconds) => {
  if (!Number.isFinite(seconds)) return "  –  ";
  const tenths = Math.round(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  return `${minutes}:${((tenths - minutes * 600) / 10).toFixed(1).padStart(4, "0")}`;
};
const phraseText = (segment) => blocks[segment.block].slice(segment.from, segment.to);
const line = (segment) => `[${fmt(segment.start)}–${fmt(segment.end)}] ${phraseText(segment)}`;
const heading = (text) => console.log(`\n=== ${text} ===`);

const results = [];
const check = (name, ok, info = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? ` — ${info}` : ""}`);
};

heading("Input");
console.log(`content: ${path.relative(root, contentFile)}`);
console.log(`srt:     ${path.relative(root, srtFile)} (${cues.length} cues, ${fmt(duration)} = ${duration} s)`);
console.log(`blocks:  ${blocks.length} (salutation + ${blocks.length - 1} paragraphs)`);

heading("Stats");
for (const [key, value] of Object.entries(stats)) console.log(`${key.padEnd(14)} ${value}`);
const accounted = stats.exact + stats.fuzzy + stats.substituted + stats.letterOnly + stats.unnarrated;
const fit = voice.judgeVoiceFit(stats);
console.log(`segments       ${segments.length}`);
console.log(`fit            ${fit.kind} (page highlight ${fit.highlight ? "on" : "off"})`);
console.log(
  `(matchRatio = (exact + fuzzy) ÷ letterWords, srtMatchRatio = srtMatched ÷ srtWords; ` +
    `judgeVoiceFit weighs both — coverage says nothing about whether the SRT belongs to this letter)`,
);

heading("Fuzzy, joined, split and substituted pairs (letter ↔ spoken)");
for (const pair of detail.pairs) {
  if (pair.kind === "exact") continue;
  const letterText = pair.letter.map((k) => detail.letterWords[k].text).join(" ");
  const spokenText = pair.spoken.map((k) => detail.spokenWords[k].text).join(" ");
  const at = detail.letterWords[pair.letter[0]].start;
  console.log(`${pair.kind.padEnd(11)} ${letterText} ↔ ${spokenText}  @${fmt(at)}`);
}
const letterOnly = detail.letterWords.filter((w) => w.kind === "letterOnly").map((w) => w.text);
const srtOnly = detail.spokenWords.filter((w) => !w.matched).map((w) => w.text);
console.log(`letter-only: ${letterOnly.length ? letterOnly.join(", ") : "(none)"}`);
console.log(`srt-only:    ${srtOnly.length ? srtOnly.join(", ") : "(none)"}`);
const unnarrated = detail.letterWords.filter((w) => w.kind === "unnarrated").map((w) => w.text);
console.log(`unnarrated:  ${unnarrated.length ? unnarrated.join(" ") : "(none)"}`);

heading("Paragraphs (first and last phrase)");
for (let block = 0; block < blocks.length; block++) {
  const own = segments.filter((s) => s.block === block);
  if (own.length === 0) {
    console.log(`#${String(block).padStart(2)}  (not narrated) ${blocks[block].slice(0, 40)}`);
    continue;
  }
  console.log(`#${String(block).padStart(2)}  ${own.length} phrases  ${fmt(own[0].start)} → ${fmt(own.at(-1).end)}`);
  console.log(`     first ${line(own[0])}`);
  if (own.length > 1) console.log(`     last  ${line(own.at(-1))}`);
}

heading("Phrases");
for (const segment of segments) console.log(`${String(segment.id).padStart(3)} #${String(segment.block).padStart(2)} ${line(segment)}`);

/* ------------------------------------------------------------------ */

heading("Checks");

check(
  "stats add up",
  accounted === stats.letterWords && stats.srtMatched + stats.srtOnly <= stats.srtWords,
  `${accounted} of ${stats.letterWords} letter words classified; ` +
    `${stats.srtMatched} matched + ${stats.srtOnly} srt-only of ${stats.srtWords} spoken words`,
);

const dropped = detail.letterWords.filter(
  (word) =>
    word.block >= 1 &&
    !segments.some((s) => s.block === word.block && s.from <= word.from && word.to <= s.to),
);
check(
  `every letter word in blocks 1..${blocks.length - 1} lies inside a segment`,
  dropped.length === 0,
  dropped.length ? `missing: ${dropped.map((w) => `#${w.block} ${w.text}`).join(", ")}` : `${segments.length} segments`,
);

const badOrder = segments.filter(
  (s, k) => !(s.start < s.end) || (k > 0 && !(s.start > segments[k - 1].start)) || s.id !== k,
);
check("starts strictly increase, start < end, ids 0..n−1", badOrder.length === 0, badOrder.map((s) => s.id).join(", "));

const overlapping = segments.filter((s, k) => {
  const prev = segments[k - 1];
  const slice = phraseText(s);
  return (
    s.from < 0 ||
    s.to > blocks[s.block].length ||
    slice !== slice.trim() ||
    !slice ||
    (prev && prev.block === s.block && prev.to > s.from) ||
    (prev && prev.block > s.block)
  );
});
check("segments are trimmed, in reading order and never overlap", overlapping.length === 0, overlapping.map((s) => s.id).join(", "));

const first = segments[0];
const last = segments.at(-1);
const isPriyaPori = /priya-pori/.test(contentFile);
check(
  "priya-pori matchRatio and srtMatchRatio at least 0.95",
  !isPriyaPori || (stats.matchRatio >= 0.95 && stats.srtMatchRatio >= 0.95),
  `${isPriyaPori ? "" : "skipped (not priya-pori), "}matchRatio ${stats.matchRatio}, srtMatchRatio ${stats.srtMatchRatio}`,
);
check(
  "priya-pori judged a match (page highlight on)",
  !isPriyaPori || (fit.kind === "match" && fit.highlight),
  `${isPriyaPori ? "" : "skipped (not priya-pori), "}${fit.kind}`,
);
if (first && cues.length) {
  const ok = Math.abs(first.start - cues[0].start) <= 0.05 && (!isPriyaPori || phraseText(first).includes("কেমন আছেন"));
  check("first phrase starts with the first cue", ok, `${line(first)} (cue at ${cues[0].start} s)`);
}
if (last && cues.length) {
  const lastCueEnd = Math.max(...cues.map((c) => c.end));
  const expected = "... দিনাজপুরের সেই মানুষটা, যে একবার দেখেই আপনাকে এঁকেছিল।";
  const ok = Math.abs(last.end - lastCueEnd) <= 0.05 && (!isPriyaPori || phraseText(last) === expected);
  check("last phrase ends with the last cue", ok, `${line(last)} (ends ${last.end} s, cue ends ${lastCueEnd} s)`);
}

check(
  "blocks equal the letter exactly",
  blocks[0] === title.trim() && blocks.slice(1).join("\n\n") === body.trim(),
);

const again = inspectVoiceAlignment(blocks, voice.parseSrt(srt));
check("deterministic (two runs deep-equal)", isDeepStrictEqual(detail, again));
check(
  "alignVoice matches buildVoiceAlignment",
  isDeepStrictEqual(voice.alignVoice(blocks, cues), voice.buildVoiceAlignment(title, body, srt)),
);

// findActiveSegment spot checks.
if (first && last) {
  const mid = segments[Math.floor(segments.length / 2)];
  const ok =
    voice.findActiveSegment(segments, first.start - 0.01) === -1 &&
    voice.findActiveSegment(segments, first.start) === 0 &&
    voice.findActiveSegment(segments, mid.start + 0.001) === mid.id &&
    voice.findActiveSegment(segments, last.end + 0.79) === last.id &&
    voice.findActiveSegment(segments, last.end + 0.81) === -1 &&
    voice.findActiveSegment(segments, Number.NaN) === -1;
  check("findActiveSegment (before / first / middle / tail hold / after)", ok);
}

/* ------------------------------------------------------------------ */

heading("Speed");
const runs = Math.max(1, Number(args.runs) || 50);
const times = [];
for (let r = 0; r < runs; r++) {
  const t0 = performance.now();
  voice.alignVoice(blocks, cues);
  times.push(performance.now() - t0);
}
times.sort((a, b) => a - b);
const median = times[Math.floor(times.length / 2)];
console.log(
  `alignVoice × ${runs}: median ${median.toFixed(2)} ms, min ${times[0].toFixed(2)} ms, max ${times.at(-1).toFixed(2)} ms ` +
    `(${stats.letterWords} × ${stats.srtWords} words)`,
);
const parseStart = performance.now();
for (let r = 0; r < runs; r++) voice.parseSrt(srt);
console.log(`parseSrt × ${runs}: mean ${((performance.now() - parseStart) / runs).toFixed(3)} ms`);
check("alignVoice median below 10 ms", median < 10, `${median.toFixed(2)} ms`);

/* ------------------------------------------------------------------ */

if (args.pauses) {
  heading("Accuracy against detected pauses");
  const pauseData = JSON.parse(readFileSync(path.resolve(args.pauses), "utf8"));
  const mids = (pauseData.pauses ?? pauseData).map((p) => (p.mid ?? (p.start + p.end) / 2));
  const window = Number(args.window) || 0.3;
  const errors = [];
  for (let k = 0; k + 1 < segments.length; k++) {
    const text = phraseText(segments[k]).replace(/[’”"')\]]+$/u, "");
    if (!/[।?!]$/u.test(text)) continue;
    const predicted = segments[k + 1].start;
    let nearest = Infinity;
    for (const mid of mids) if (Math.abs(mid - predicted) < Math.abs(nearest)) nearest = mid - predicted;
    errors.push({ k, predicted, error: nearest });
  }
  const abs = errors.map((e) => Math.abs(e.error)).sort((a, b) => a - b);
  const hits = abs.filter((e) => e <= window).length;
  const pct = (q) => abs[Math.min(abs.length - 1, Math.floor(q * abs.length))];
  const signed = errors.map((e) => e.error).sort((a, b) => a - b);
  console.log(
    `sentence boundaries: ${errors.length}; within ±${window.toFixed(2)} s: ${hits} (${((100 * hits) / errors.length).toFixed(1)}%)`,
  );
  console.log(
    `|error| median ${pct(0.5).toFixed(3)} s, p95 ${pct(0.95).toFixed(3)} s, max ${abs.at(-1).toFixed(3)} s; ` +
      `signed median ${signed[Math.floor(signed.length / 2)].toFixed(3)} s (pause mid − predicted)`,
  );
  for (const e of errors.filter((x) => Math.abs(x.error) > window)) {
    console.log(`  miss ${e.error >= 0 ? "+" : ""}${e.error.toFixed(2)} s  before ${line(segments[e.k + 1])}`);
  }
  check(`≥ 85% of sentence boundaries within ±${window} s of a pause`, hits / errors.length >= 0.85);
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${failed.length ? `${failed.length} check(s) FAILED` : `All ${results.length} checks passed`}`);
process.exit(failed.length ? 1 : 0);
