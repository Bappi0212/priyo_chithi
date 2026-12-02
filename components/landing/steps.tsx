import { ImagePlus, Send, type LucideIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import { BRAND } from "@/lib/constants";
import { Reveal } from "./motion";
import { SectionHeading } from "./section-heading";

interface Step {
  numeral: string;
  title: string;
  text: string;
  icon: LucideIcon | "whatsapp";
}

const STEPS: readonly Step[] = [
  {
    numeral: "১",
    title: "প্যাকেজ বেছে মেসেজ দিন",
    text: "পছন্দের প্যাকেজটি বেছে নিয়ে হোয়াটসঅ্যাপে আমাদের একটি মেসেজ দিন।",
    icon: "whatsapp",
  },
  {
    numeral: "২",
    title: "তথ্য ও ছবি পাঠান",
    text: "নাম, অনুষ্ঠানের তারিখ-সময়, ভেন্যুর ঠিকানা আর পছন্দের ছবিগুলো পাঠিয়ে দিন।",
    icon: ImagePlus,
  },
  {
    numeral: "৩",
    title: "লিংক পেয়ে শেয়ার করুন",
    text: "আপনার চিঠির নিজস্ব লিংক হাতে পেয়ে প্রিয়জনদের হোয়াটসঅ্যাপ বা মেসেঞ্জারে পাঠিয়ে দিন।",
    icon: Send,
  },
];

export function Steps() {
  return (
    <section
      aria-labelledby="steps-title"
      className="relative bg-ivory-50 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="steps-title"
          kicker="How It Works"
          title="তিনটি সহজ ধাপ"
          lead="ডিজাইন, লেখা সাজানো আর ওয়েবসাইট তৈরির কাজ আমাদের — আপনি শুধু গল্পটা বলুন।"
        />

        <div className="relative mt-14 md:mt-16">
          {/* A gold hairline that threads the three numerals together on wider screens. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 right-[16%] left-[16%] hidden h-px bg-linear-to-r from-gold-500/0 via-gold-500/60 to-gold-500/0 md:block"
          />
          <ol className="relative grid gap-12 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, index) => (
              <Reveal key={step.numeral} as="li" delay={index * 0.1} className="relative">
                <div className="flex h-full flex-col items-center rounded-[1.75rem] px-4 text-center">
                  <span className="relative grid size-20 place-items-center rounded-full border border-gold-500/60 bg-ivory-50 shadow-[inset_0_0_0_5px_var(--color-ivory-50),inset_0_0_0_6px_rgb(200_162_82/0.4)]">
                    <span className="font-serif text-[2.1rem] leading-[1.35] font-semibold text-maroon-900">
                      {step.numeral}
                    </span>
                    <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-maroon-900 text-gold-300 shadow-card">
                      {step.icon === "whatsapp" ? (
                        <WhatsAppIcon size={16} />
                      ) : (
                        <step.icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                      )}
                    </span>
                  </span>
                  <h3 className="mt-6 font-serif text-xl leading-[1.5] font-semibold text-maroon-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-xs text-base leading-[1.8] text-ink-600">{step.text}</p>
                  {index === 2 && (
                    <p
                      lang="en"
                      className="mt-3 rounded-full border border-gold-500/40 bg-ivory-100 px-3.5 py-1 font-sans text-[14px] text-maroon-800"
                    >
                      {BRAND.domain}/your-name
                    </p>
                  )}
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
