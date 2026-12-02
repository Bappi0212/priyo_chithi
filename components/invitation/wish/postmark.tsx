import { BN_MONTHS, formatBnDate, parseYmd, toBnDigits } from "@/lib/bn";
import { cn } from "@/lib/utils";

export interface PostmarkProps {
  /** `YYYY-MM-DD`; renders nothing when empty or invalid. */
  date: string;
  className?: string;
}

/**
 * The birthday as a round postmark stamped on the corner of the portrait —
 * day, month and a small year, like the date on a posted letter.
 */
export function Postmark({ date, className }: PostmarkProps) {
  const ymd = parseYmd(date);
  if (!ymd) return null;

  return (
    <div
      role="img"
      aria-label={`জন্মদিন: ${formatBnDate(date)}`}
      className={cn(
        "relative grid size-24 place-items-center rounded-full bg-inv-surface text-inv-primary shadow-[0_10px_24px_-12px_rgb(0_0_0/0.45)]",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        className="absolute inset-0 size-full"
      >
        <circle cx="50" cy="50" r="46" strokeWidth="1.6" />
        <circle cx="50" cy="50" r="40.5" strokeWidth="0.8" strokeDasharray="1.6 2.6" />
      </svg>
      <span aria-hidden="true" className="relative flex flex-col items-center font-serif">
        <span className="text-[1.75rem] leading-[1.35] font-bold">{toBnDigits(ymd.day)}</span>
        <span className="-mt-0.5 text-[13px] leading-[1.5] font-semibold">{BN_MONTHS[ymd.month - 1]}</span>
        <span className="text-[12px] leading-[1.5] opacity-80">{toBnDigits(ymd.year)}</span>
      </span>
    </div>
  );
}
