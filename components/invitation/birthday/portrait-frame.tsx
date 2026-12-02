import type { ReactNode } from "react";
import { DECORATIVE, dotRing, ring, scallops } from "@/components/ornaments/geometry";
import { cn } from "@/lib/utils";

const SCALLOP = `${scallops(95, 30, 4.6)}Z`;
const BEADS = dotRing(89.5, 64, 2.1);
const HAIRLINE_RING = ring(84);
const OUTER_RING = ring(99);

export interface PortraitFrameProps {
  /** `theme.tone`: light themes get a scalloped paper mount, dark themes a beaded gold bezel. */
  tone: "light" | "dark";
  /** The circular portrait; it is laid over the centre of the mount. */
  children: ReactNode;
  className?: string;
}

/**
 * A round portrait mount: the photograph sits in a scalloped paper doily
 * with a ring of coloured beads (light themes) or inside a fine gold bezel
 * with beading and a double hairline (dark themes).
 */
export function PortraitFrame({ tone, children, className }: PortraitFrameProps) {
  const dark = tone === "dark";
  return (
    <div className={cn("relative aspect-square", className)}>
      <svg
        {...DECORATIVE}
        viewBox="-100 -100 200 200"
        className="absolute inset-0 size-full overflow-visible"
      >
        {dark ? (
          <>
            <path d={OUTER_RING} fill="none" strokeWidth="0.8" className="stroke-inv-accent/45" />
            <circle r="95" className="fill-inv-base-2" />
            <path d={OUTER_RING} fill="none" strokeWidth="0.8" className="stroke-inv-accent/45" transform="scale(0.955)" />
            <path {...BEADS} className="stroke-inv-accent" />
            <path d={HAIRLINE_RING} fill="none" strokeWidth="0.8" className="stroke-inv-accent/70" />
          </>
        ) : (
          <>
            <path
              d={SCALLOP}
              className="fill-inv-surface stroke-inv-line drop-shadow-[0_14px_22px_color-mix(in_oklab,var(--inv-primary-deep)_28%,transparent)]"
              strokeWidth="1"
            />
            <path {...BEADS} strokeDasharray="0.001 1.999" className="stroke-inv-primary/70" />
            <path {...BEADS} strokeDasharray="0.001 1.999" strokeDashoffset="1" className="stroke-inv-accent" />
            <path d={HAIRLINE_RING} fill="none" strokeWidth="0.8" strokeDasharray="3 3" className="stroke-inv-primary/40" />
          </>
        )}
      </svg>
      {/* The photograph fills the inner 80% of the mount (radius 80 of 100). */}
      <div className="absolute inset-[10%] overflow-hidden rounded-full">{children}</div>
    </div>
  );
}
