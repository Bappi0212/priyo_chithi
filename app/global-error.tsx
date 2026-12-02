"use client";

import "./globals.css";

/**
 * Last-resort boundary: replaces the root layout, so it brings its own
 * document and relies on system fonts that cover Bengali.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="bn">
      <body
        className="flex min-h-dvh flex-col items-center justify-center bg-ivory-100 px-6 text-center text-ink-900"
        style={{
          fontFamily:
            '"Kohinoor Bangla", "Noto Sans Bengali", "Nirmala UI", "Bangla Sangam MN", system-ui, sans-serif',
        }}
      >
        <div
          aria-hidden="true"
          className="mb-8 flex size-16 items-center justify-center rounded-full border border-gold-500 bg-maroon-900 text-2xl text-gold-300"
        >
          <svg viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <rect x="5" y="9" width="22" height="15" rx="2" />
            <path d="M6 10.5 16 18l10-7.5" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="max-w-md text-[1.6rem] leading-[1.5] font-semibold text-maroon-900">
          কিছু একটা ঠিক হয়নি
        </h1>
        <p className="mt-4 max-w-md text-base leading-[1.85] text-ink-600">
          পাতাটি খোলা যাচ্ছে না। একটু পরে আরেকবার চেষ্টা করুন।
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-8 min-h-12 rounded-xl bg-maroon-900 px-6 text-base font-semibold text-ivory-50 shadow-card active:bg-maroon-950"
        >
          আবার চেষ্টা করুন
        </button>
      </body>
    </html>
  );
}
