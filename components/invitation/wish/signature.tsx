import { cn } from "@/lib/utils";

export interface SignatureProps {
  /** Sender's name; renders nothing when empty. */
  name: string;
  /** `lg` for the hero, `md` inside the letter and the surprise note. */
  size?: "md" | "lg";
  align?: "center" | "end";
  /** Closing word before the name. */
  closing?: string;
  className?: string;
}

/**
 * "ভালোবাসাসহ — নাম" signed the way a letter is: a quiet closing word and
 * the name set slightly askew in the serif with a pen-stroke swash beneath.
 */
export function Signature({
  name,
  size = "md",
  align = "center",
  closing = "ভালোবাসাসহ —",
  className,
}: SignatureProps) {
  const sender = name.trim();
  if (!sender) return null;
  const large = size === "lg";

  return (
    <p
      className={cn(
        "flex flex-col",
        align === "center" ? "items-center text-center" : "items-end text-end",
        className,
      )}
    >
      <span className="font-serif text-[15px] leading-[1.8] text-inv-muted">{closing}</span>
      <span
        className={cn(
          "relative mt-1 inline-block max-w-full -rotate-[2.5deg] px-2 pb-2 font-serif font-semibold break-words text-inv-primary",
          large ? "text-[1.85rem] leading-[1.5] sm:text-[2.1rem]" : "text-[1.6rem] leading-[1.5]",
        )}
      >
        {sender}
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 120 12"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-3 w-full text-inv-accent"
        >
          <path
            d="M3 8.5C22 3.5 42 10.5 63 6.2S101 2.4 117 5.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </span>
    </p>
  );
}
