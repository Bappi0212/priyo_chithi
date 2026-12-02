import type { ReactNode } from "react";
import { AlponaDivider } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { Reveal } from "./motion";

export interface SectionHeadingProps {
  /** Short English kicker set in tracked small capitals (Latin only). */
  kicker: string;
  title: ReactNode;
  lead?: ReactNode;
  /** `light` = maroon/ink on ivory; `dark` = ivory/gold on maroon. */
  tone?: "light" | "dark";
  align?: "center" | "start";
  id?: string;
  className?: string;
}

/** Kicker, large Bengali serif title, alpona rule and an optional lead paragraph. */
export function SectionHeading({
  kicker,
  title,
  lead,
  tone = "light",
  align = "center",
  id,
  className,
}: SectionHeadingProps) {
  const dark = tone === "dark";
  const centered = align === "center";
  return (
    <Reveal
      className={cn(
        "flex flex-col gap-4",
        centered ? "mx-auto max-w-2xl items-center text-center" : "items-start",
        className,
      )}
    >
      <p
        lang="en"
        className={cn(
          "font-display text-[0.8rem] font-semibold tracking-[0.32em] uppercase",
          dark ? "text-gold-300" : "text-gold-700",
        )}
      >
        {kicker}
      </p>
      <h2
        id={id}
        className={cn(
          "font-serif text-[1.85rem] leading-[1.45] font-semibold sm:text-4xl sm:leading-[1.4] lg:text-[2.75rem]",
          dark ? "text-ivory-100" : "text-maroon-900",
        )}
      >
        {title}
      </h2>
      <AlponaDivider
        variant="compact"
        size={150}
        className={dark ? "text-gold-300/80" : "text-gold-500"}
      />
      {lead && (
        <p
          className={cn(
            "max-w-xl text-base leading-[1.85] sm:text-[1.0625rem]",
            dark ? "text-ivory-200/85" : "text-ink-600",
          )}
        >
          {lead}
        </p>
      )}
    </Reveal>
  );
}
