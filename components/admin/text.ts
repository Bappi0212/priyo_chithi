/** First user-perceived character (keeps Bengali conjuncts and matras together). */
export function firstGrapheme(text: string, fallback: string): string {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("bn", { granularity: "grapheme" });
    for (const part of segmenter.segment(trimmed)) return part.segment;
  }
  return Array.from(trimmed)[0] ?? fallback;
}
