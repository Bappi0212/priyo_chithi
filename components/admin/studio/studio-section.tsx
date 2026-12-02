"use client";

import { ChevronDown, CircleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { SectionId } from "./model";

export interface StudioSectionProps {
  id: SectionId;
  icon: LucideIcon;
  title: string;
  /** Bengali companion of the title. */
  titleBn: string;
  /** One-line state shown while collapsed ("2 events · main: শুভ বিবাহ"). */
  summary?: ReactNode;
  open: boolean;
  onToggle: (id: SectionId) => void;
  errorCount?: number;
  /** Extra actions in the header row (only visible while open). */
  action?: ReactNode;
  children: ReactNode;
}

/**
 * Collapsible form card. Collapsed content stays mounted (only hidden) so
 * an upload in progress or a half-typed field survives folding a section.
 */
export function StudioSection({
  id,
  icon: Icon,
  title,
  titleBn,
  summary,
  open,
  onToggle,
  errorCount = 0,
  action,
  children,
}: StudioSectionProps) {
  const panelId = `studio-panel-${id}`;
  const headingId = `studio-heading-${id}`;

  return (
    <section
      id={`studio-section-${id}`}
      aria-labelledby={headingId}
      className={cn(
        "scroll-mt-40 rounded-2xl border bg-white shadow-card transition-colors duration-200 lg:scroll-mt-28",
        errorCount > 0 ? "border-red-600/40" : "border-gold-500/30",
      )}
    >
      <div className="flex items-start gap-2 p-2 sm:p-3">
        <h2 id={headingId} className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => onToggle(id)}
            className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition-colors duration-200 hover:bg-maroon-900/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700 sm:px-3"
          >
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-500/40 bg-ivory-50 text-gold-700"
            >
              <Icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-serif text-[17px] leading-[1.5] font-semibold text-maroon-900">
                  {title}
                </span>
                <span className="text-[15px] leading-[1.6] text-gold-700">{titleBn}</span>
              </span>
              {summary && !open ? (
                <span className="mt-0.5 block text-[15px] leading-[1.6] break-words text-ink-500">
                  {summary}
                </span>
              ) : null}
            </span>
            {errorCount > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-600/10 px-2.5 py-1 text-[15px] leading-[1.3] font-semibold text-red-700">
                <CircleAlert aria-hidden="true" className="size-4" />
                {errorCount}
                <span className="sr-only">{errorCount === 1 ? "problem" : "problems"}</span>
              </span>
            ) : null}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-5 shrink-0 text-ink-500 transition-transform duration-300 ease-luxe",
                open && "rotate-180",
              )}
            />
          </button>
        </h2>
        {action && open ? <div className="shrink-0 pt-2">{action}</div> : null}
      </div>
      <div id={panelId} hidden={!open} className="border-t border-gold-500/20 px-4 pt-5 pb-6 sm:px-6">
        {children}
      </div>
    </section>
  );
}

/** Small uppercase-free group label inside a section. */
export function GroupLabel({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <h3 className="shrink-0 font-serif text-base leading-[1.6] font-semibold text-maroon-900">
        {children}
      </h3>
      <span aria-hidden="true" className="h-px flex-1 bg-gold-500/30" />
      {hint ? <span className="shrink-0 text-[15px] leading-[1.6] text-ink-500">{hint}</span> : null}
    </div>
  );
}
