import { WaxSeal } from "@/components/brand";
import { LotusMotif } from "@/components/ornaments";

/**
 * The static-shell fallback shown for a moment before an invitation streams
 * in: a small sealed envelope on warm ivory with a slow gold shimmer.
 * Tiny, script-free, and safe as a Server Component or a Suspense fallback.
 * It fills the viewport like the envelope scene that replaces it.
 */
export function LetterLoading() {
  return (
    <div
      role="status"
      lang="bn"
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-ivory-100 px-6"
    >
      <div aria-hidden="true" className="bg-paper pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(42% 32% at 50% 48%, rgb(226 194 117 / 0.26), transparent 72%)",
        }}
      />

      <div aria-hidden="true" className="relative w-32 animate-float">
        <div
          className="relative aspect-[3/2] overflow-hidden rounded-[4px] bg-maroon-800"
          style={{ boxShadow: "0 18px 34px -18px rgb(45 8 17 / 0.55)" }}
        >
          <div
            className="absolute inset-0 bg-linear-to-b from-maroon-700 to-maroon-900"
            style={{ clipPath: "polygon(0 100%, 50% 46%, 100% 100%)" }}
          />
          <div
            className="absolute inset-0 bg-linear-to-b from-maroon-800 to-maroon-950"
            style={{ clipPath: "polygon(0 0, 100% 0, 50% 58%)" }}
          />
          <div className="shimmer-gold absolute inset-0 opacity-25" />
          <div className="absolute inset-0 rounded-[4px] border border-gold-300/45" />
        </div>
        <div className="absolute top-[58%] left-1/2 -translate-x-1/2 -translate-y-1/2">
          <WaxSeal size={40} tone="brand" shimmer>
            <LotusMotif size={16} />
          </WaxSeal>
        </div>
      </div>

      <p className="relative mt-8 font-serif text-base leading-[1.8] text-maroon-900">চিঠি আসছে…</p>
    </div>
  );
}

export default LetterLoading;
