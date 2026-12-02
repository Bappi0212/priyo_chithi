/**
 * The celebration burst that greets birthday pages: two bursts from the
 * lower corners, a second smaller pair, then a short soft fall from the
 * top. `canvas-confetti` is imported on demand so it never weighs on the
 * first paint, and everything can be cancelled at any moment.
 *
 * Browser-only: call from event handlers or effects, never while rendering.
 */

export interface CelebrationOptions {
  /** With reduced motion nothing is fired. */
  reducedMotion?: boolean;
  /** Wait before the first burst (e.g. until an opening animation reaches its peak). */
  delayMs?: number;
}

/** Above the envelope overlay and floating controls. */
const CONFETTI_Z_INDEX = 80;
const FALL_DURATION_MS = 2600;
const FALL_INTERVAL_MS = 220;

/** Starts the celebration and returns a function that stops it and clears the canvas. */
export function fireCelebration(
  palette: readonly string[],
  { reducedMotion = false, delayMs = 0 }: CelebrationOptions = {},
): () => void {
  if (reducedMotion || typeof window === "undefined") return () => {};

  let cancelled = false;
  const timers: Array<ReturnType<typeof setTimeout>> = [];
  let reset: (() => void) | null = null;
  const colors = palette.length > 0 ? [...palette] : undefined;

  const later = (ms: number, run: () => void) => {
    timers.push(setTimeout(() => !cancelled && run(), ms));
  };

  import("canvas-confetti")
    .then(({ default: confetti }) => {
      if (cancelled) return;
      reset = () => confetti.reset();
      const base = {
        colors,
        zIndex: CONFETTI_Z_INDEX,
        disableForReducedMotion: true,
      } as const;

      const corners = (count: number, velocity: number, spread: number) => {
        confetti({
          ...base,
          particleCount: count,
          angle: 62,
          spread,
          startVelocity: velocity,
          origin: { x: 0, y: 0.98 },
          ticks: 260,
          gravity: 0.95,
          scalar: 0.95,
        });
        confetti({
          ...base,
          particleCount: count,
          angle: 118,
          spread,
          startVelocity: velocity,
          origin: { x: 1, y: 0.98 },
          ticks: 260,
          gravity: 0.95,
          scalar: 0.95,
        });
      };

      later(delayMs, () => corners(70, 58, 52));
      later(delayMs + 320, () => corners(38, 44, 70));

      // A soft fall of a few pieces at a time from just above the viewport.
      const fallStart = delayMs + 650;
      for (let at = 0; at < FALL_DURATION_MS; at += FALL_INTERVAL_MS) {
        later(fallStart + at, () => {
          confetti({
            ...base,
            particleCount: 3,
            angle: 270,
            spread: 40,
            startVelocity: 4,
            gravity: 0.42,
            drift: Math.random() - 0.5,
            ticks: 420,
            scalar: 0.85,
            origin: { x: 0.08 + Math.random() * 0.84, y: -0.06 },
          });
        });
      }
    })
    .catch(() => undefined);

  return () => {
    cancelled = true;
    for (const timer of timers) clearTimeout(timer);
    timers.length = 0;
    reset?.();
  };
}

/**
 * Holds at most one running celebration so a component can fire it from a
 * click handler and stop it from an effect cleanup.
 */
export class Celebration {
  private cancel: (() => void) | null = null;

  fire(palette: readonly string[], options?: CelebrationOptions): void {
    this.stop();
    this.cancel = fireCelebration(palette, options);
  }

  stop(): void {
    this.cancel?.();
    this.cancel = null;
  }
}
