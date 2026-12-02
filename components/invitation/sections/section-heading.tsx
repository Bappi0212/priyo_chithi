import type { ReactNode } from "react";
import { ThemeOrnament } from "@/components/ornaments";
import type { OrnamentStyle } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";
import { isLatinText } from "./utils";

export interface SectionHeadingProps {
  /** Small line above the title. Latin text is set in the display face as tracked small caps. */
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: "center" | "start";
  /** Divider ornament under the title (`theme.ornament`), or `false` for none. */
  ornament?: OrnamentStyle | false;
  /** `theme.tone` — picks the ornament variant. */
  tone?: "light" | "dark";
  /** Heading level. Defaults to `h2`. */
  as?: "h1" | "h2" | "h3";
  /** Id for the title, to label the surrounding section with `aria-labelledby`. */
  id?: string;
  /** Wrap in a reveal-on-scroll animation (default `true`). */
  reveal?: boolean;
  className?: string;
  titleClassName?: string;
}

/**
 * Section title in the stationery style: an optional eyebrow, the title in
 * the Bengali serif, a quiet subtitle and the theme's divider ornament.
 */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  ornament = false,
  tone = "light",
  as: Heading = "h2",
  id,
  reveal = true,
  className,
  titleClassName,
}: SectionHeadingProps) {
  const centered = align === "center";
  const latinEyebrow = typeof eyebrow === "string" && isLatinText(eyebrow);

  const content = (
    <>
      {eyebrow ? (
        <p
          lang={latinEyebrow ? "en" : undefined}
          className={cn(
            // Accent metals are too faint for small text on light paper; the deep primary carries it.
            "mb-2",
            tone === "dark" ? "text-inv-accent" : "text-inv-primary-deep",
            latinEyebrow
              ? "font-display text-[0.8rem] leading-[1.6] font-semibold tracking-[0.32em] uppercase"
              : "font-serif text-[15px] leading-[1.7] font-semibold",
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <Heading
        id={id}
        className={cn(
          "font-serif text-[1.7rem] leading-[1.5] font-semibold text-balance text-inv-ink sm:text-[2rem]",
          titleClassName,
        )}
      >
        {title}
      </Heading>
      {ornament ? (
        <div className={cn("mt-3 flex w-full", centered ? "justify-center" : "justify-start")}>
          {/* Sized by a wrapper: some dividers carry their own width classes, which cn() does not override. */}
          <div className="flex w-56 max-w-full justify-center">
            <ThemeOrnament ornament={ornament} tone={tone} placement="divider" />
          </div>
        </div>
      ) : null}
      {subtitle ? (
        <p
          className={cn(
            "mt-3 max-w-xl text-base leading-[1.8] text-pretty text-inv-muted",
            centered && "mx-auto",
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </>
  );

  const classes = cn(
    "flex flex-col",
    centered ? "items-center text-center" : "items-start text-start",
    className,
  );

  return reveal ? (
    <Reveal as="header" className={classes}>
      {content}
    </Reveal>
  ) : (
    <header className={classes}>{content}</header>
  );
}
