import { DECORATIVE, dotRing, ring, scallops } from "@/components/ornaments/geometry";
import { bnOrdinal } from "@/lib/bn";
import { getAgeLabel } from "@/lib/invitation";
import type { BirthdayInviteContent } from "@/lib/types";
import { cn } from "@/lib/utils";

const EDGE = `${scallops(47, 22, 4.5)}Z`;
const INNER = ring(38.5);
const BEADS = dotRing(42.5, 44, 1.5);
const TAIL_LEFT = "M-21 30L-37 86L-27.5 79L-19 90L-4 38Z";
const TAIL_RIGHT = "M21 30L37 86L27.5 79L19 90L4 38Z";

export interface AgeBadgeProps {
  birthday: BirthdayInviteContent;
  className?: string;
}

/**
 * The rosette sticker that sits on the honoree's portrait: a scalloped
 * medal in the theme's primary colour with two ribbon tails, reading
 * "৫ম জন্মদিন" (or the admin's own label, or "শুভ জন্মদিন").
 */
export function AgeBadge({ birthday, className }: AgeBadgeProps) {
  const label = getAgeLabel(birthday);
  const generated = !birthday.age_label.trim() && birthday.age !== null && birthday.age > 0;
  const ordinal = generated && birthday.age !== null ? bnOrdinal(birthday.age) : null;

  return (
    <div className={cn("relative aspect-[120/150] w-[7.25rem] sm:w-[8.5rem]", className)}>
      <svg
        {...DECORATIVE}
        viewBox="-60 -60 120 150"
        className="absolute inset-0 size-full overflow-visible drop-shadow-[0_8px_10px_color-mix(in_oklab,var(--inv-primary-deep)_45%,transparent)]"
      >
        <path d={TAIL_LEFT} className="fill-inv-primary-deep" />
        <path d={TAIL_RIGHT} className="fill-inv-primary-deep" />
        <path d={EDGE} className="fill-inv-primary" />
        <path {...BEADS} className="stroke-inv-on-primary opacity-45" />
        <path
          d={INNER}
          fill="none"
          strokeWidth="1"
          strokeDasharray="2.4 2.6"
          className="stroke-inv-on-primary opacity-70"
        />
      </svg>
      {/* The medal's circle is the top 120/150 of the box. */}
      <p className="absolute inset-x-0 top-0 grid aspect-square place-items-center px-[22%] text-center text-inv-on-primary">
        {ordinal ? (
          <span className="flex flex-col items-center">
            <span className="font-serif text-[1.85rem] leading-[1.35] font-bold sm:text-[2.2rem]">
              {ordinal}
            </span>
            <span className="-mt-0.5 font-serif text-[15px] leading-[1.5] font-semibold sm:text-base">
              জন্মদিন
            </span>
          </span>
        ) : (
          <span className="font-serif text-[15px] leading-[1.45] font-semibold text-balance break-words sm:text-base">
            {label}
          </span>
        )}
      </p>
    </div>
  );
}
