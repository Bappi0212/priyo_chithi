"use client";

import { LogoWordmark, WaxSeal } from "@/components/brand";
import { AlponaDivider, LotusMotif } from "@/components/ornaments";
import { ButtonLink } from "@/components/ui/button-link";
import { Button } from "@/components/ui/button";

export interface ErrorLetterProps {
  /** Re-fetches and re-renders the failed segment (the `retry` prop of an error boundary). */
  onRetry: () => void;
  title?: string;
  body?: string;
}

/**
 * The kind, branded "something went wrong" screen shared by the app-level and
 * invitation-level error boundaries. Brand palette only; no technical detail.
 */
export function ErrorLetter({
  onRetry,
  title = "চিঠিটি এই মুহূর্তে খোলা যাচ্ছে না",
  body = "কোথাও একটু সমস্যা হয়েছে, এতে আপনার কোনো দোষ নেই। ইন্টারনেট সংযোগ দেখে নিয়ে আরেকবার চেষ্টা করুন।",
}: ErrorLetterProps) {
  return (
    <main
      lang="bn"
      className="relative flex min-h-dvh flex-col items-center overflow-x-clip bg-ivory-100 px-6 pt-16 pb-10 text-ink-900"
    >
      <div aria-hidden="true" className="bg-paper pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[60%]"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 30%, rgb(226 194 117 / 0.22), transparent 70%)",
        }}
      />

      <div className="relative flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
        <WaxSeal size={72} tone="brand">
          <LotusMotif size={30} />
        </WaxSeal>

        <h1 className="mt-10 font-serif text-[1.65rem] leading-[1.5] font-semibold text-maroon-900 sm:text-3xl">
          {title}
        </h1>
        <AlponaDivider variant="compact" size={150} className="mt-4 text-gold-500" />
        <p role="status" className="mt-5 text-base leading-[1.85] text-ink-600 sm:text-[17px]">
          {body}
        </p>

        <div className="mt-9 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row">
          <Button size="lg" onClick={onRetry}>
            আবার চেষ্টা করুন
          </Button>
          <ButtonLink href="/" variant="secondary" size="lg">
            প্রথম পাতায় ফিরুন
          </ButtonLink>
        </div>
      </div>

      <footer className="relative mt-12 flex flex-col items-center text-center">
        <LogoWordmark size="sm" withMark={false} className="opacity-80" />
      </footer>
    </main>
  );
}
