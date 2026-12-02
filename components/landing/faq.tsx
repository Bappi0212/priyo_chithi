import { Plus } from "lucide-react";
import { Reveal } from "./motion";
import { SectionHeading } from "./section-heading";

const FAQS = [
  {
    q: "অতিথিদের কি কোনো অ্যাপ নামাতে হবে?",
    a: "না। চিঠিটি একটি সাধারণ ওয়েবসাইট — লিংকে চাপ দিলেই ফোনের যেকোনো ব্রাউজারে খুলে যায়। কোনো অ্যাপ, অ্যাকাউন্ট বা লগইন লাগে না।",
  },
  {
    q: "হোয়াটসঅ্যাপ আর মেসেঞ্জারে পাঠানো যাবে?",
    a: "অবশ্যই। লিংকটি হোয়াটসঅ্যাপ, মেসেঞ্জার, ফেসবুক বা এসএমএস — যেখানে খুশি পাঠাতে পারেন। হোয়াটসঅ্যাপ ও মেসেঞ্জারে লিংকের সঙ্গে ছবি ও শিরোনামসহ একটি প্রিভিউ কার্ডও দেখা যায়।",
  },
  {
    q: "লিংক পাঠানোর পর কোনো তথ্য বদলানো যাবে?",
    a: "হ্যাঁ। পেজটি লাইভ, তাই সময়, ভেন্যু বা ছবি বদলাতে চাইলে আমাদের জানালেই আমরা আপডেট করে দিই — লিংক একই থাকে, অতিথিরা সব সময় সর্বশেষ তথ্যটাই দেখেন।",
  },
  {
    q: "অতিথিরা কি উপস্থিতি জানাতে পারবেন?",
    a: "পারবেন। নিমন্ত্রণপত্রেই আছে উপস্থিতি জানানোর (RSVP) ঘর — অতিথিরা জানান আসছেন কি না, সঙ্গে কতজন, আর চাইলে লিখে যান শুভেচ্ছা।",
  },
  {
    q: "অনুষ্ঠান শেষে লিংকটি কি বন্ধ রাখা যায়?",
    a: "হ্যাঁ। আপনি জানালেই লিংকটি বন্ধ করে দেওয়া যায়, আবার প্রয়োজনে চালু করা যায়। বন্ধ থাকার সময় অতিথিরা কোনো ভাঙা পাতা দেখবেন না, দেখবেন একটি পরিপাটি চিঠি: “এই চিঠিটি এখন আর খোলা নেই”।",
  },
] as const;

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="bg-ivory-100 py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="faq-title" kicker="Questions" title="যা জানতে চান" />

        <Reveal className="mt-12 sm:mt-14">
          <div className="divide-y divide-gold-500/25 rounded-[1.75rem] border border-gold-500/30 bg-ivory-50 px-5 shadow-card sm:px-8">
            {FAQS.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex min-h-14 list-none items-center justify-between gap-4 rounded-lg py-3 font-serif text-[1.0625rem] leading-[1.6] font-semibold text-maroon-900 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-gold-500/50 text-gold-600 transition-transform duration-300 ease-luxe group-open:rotate-45"
                  >
                    <Plus className="size-4" strokeWidth={1.8} />
                  </span>
                </summary>
                <p className="pb-5 pr-10 text-base leading-[1.85] text-ink-600">{item.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
