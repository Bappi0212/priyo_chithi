/**
 * "Follow the voice" state for the read-along letter.
 *
 * While the narration plays, the page gently keeps the phrase being spoken
 * in view. Any manual scrolling pauses that; a tap on the "চলমান লাইনে
 * ফিরুন" pill, a seek, a replay or pressing play re-engages it.
 *
 * A tiny subscribe/snapshot store (like the audio engines) so React reads
 * it through `useSyncExternalStore`. It also keeps the two DOM nodes the
 * follow controller measures — the voiced letter and the sticky player bar
 * — which components attach with callback refs.
 */

export type FollowDirection = "up" | "down";

/** How long the active phrase must stay off-screen (while following) before the pill offers a way back. */
const LOST_AFTER_MS = 900;

export class VoiceFollow {
  private listeners = new Set<() => void>();
  private following = true;
  private held = false;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private onScreen = true;
  private lost = false;
  private lostTimer: ReturnType<typeof setTimeout> | null = null;
  private direction: FollowDirection = "down";
  private letter: HTMLElement | null = null;
  private bar: HTMLElement | null = null;

  /* ---------------------------- store API ---------------------------- */

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Auto-scroll is engaged (no manual scroll since the last play / seek / pill tap). */
  isFollowing = (): boolean => this.following;
  /** The opening dwell over the hero is still running: no follow-scroll yet. */
  isHeld = (): boolean => this.held;
  /** The active phrase is off-screen and has stayed so for a moment. */
  isLost = (): boolean => this.lost;
  /** Where the active phrase lies relative to the reading position. */
  getDirection = (): FollowDirection => this.direction;

  private notify(): void {
    for (const listener of this.listeners) listener();
  }

  /* ----------------------------- controls ---------------------------- */

  engage(): void {
    if (this.following) return;
    this.following = true;
    this.notify();
  }

  release(): void {
    if (!this.following) return;
    this.following = false;
    this.notify();
  }

  /** Keep the page still for `ms` (the first words play over the hero portrait). */
  hold(ms: number): void {
    if (this.holdTimer !== null) clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null;
      this.held = false;
      this.notify();
    }, ms);
    if (!this.held) {
      this.held = true;
      this.notify();
    }
  }

  /** Reported by the follow controller's IntersectionObserver for the active phrase. */
  setOnScreen(onScreen: boolean, direction: FollowDirection): void {
    let changed = false;
    if (direction !== this.direction) {
      this.direction = direction;
      changed = true;
    }
    if (onScreen !== this.onScreen) {
      this.onScreen = onScreen;
      if (this.lostTimer !== null) {
        clearTimeout(this.lostTimer);
        this.lostTimer = null;
      }
      if (onScreen) {
        if (this.lost) {
          this.lost = false;
          changed = true;
        }
      } else {
        this.lostTimer = setTimeout(() => {
          this.lostTimer = null;
          if (this.onScreen || this.lost) return;
          this.lost = true;
          this.notify();
        }, LOST_AFTER_MS);
      }
    }
    if (changed) this.notify();
  }

  /* ------------------------------ DOM nodes --------------------------- */

  /** Callback ref for the voiced letter container. */
  attachLetter = (node: HTMLElement | null): (() => void) | void => {
    if (!node) return;
    this.letter = node;
    return () => {
      if (this.letter === node) this.letter = null;
    };
  };

  /** Callback ref for the sticky player bar. */
  attachBar = (node: HTMLElement | null): (() => void) | void => {
    if (!node) return;
    this.bar = node;
    return () => {
      if (this.bar === node) this.bar = null;
    };
  };

  /** The rendered phrase with this segment id, if the voiced letter is on the page. */
  findSegment(id: number): HTMLElement | null {
    if (id < 0 || !this.letter) return null;
    return this.letter.querySelector<HTMLElement>(`[data-voice-seg="${id}"]`);
  }

  /** Bottom edge of the sticky player bar in viewport pixels (0 when it is not on screen). */
  barBottom(): number {
    if (!this.bar) return 0;
    const rect = this.bar.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight ? rect.bottom : 0;
  }

  /** Back to the initial state and cancel timers. */
  reset(): void {
    if (this.holdTimer !== null) clearTimeout(this.holdTimer);
    if (this.lostTimer !== null) clearTimeout(this.lostTimer);
    this.holdTimer = null;
    this.lostTimer = null;
    const changed = !this.following || this.held || this.lost;
    this.following = true;
    this.held = false;
    this.onScreen = true;
    this.lost = false;
    if (changed) this.notify();
  }
}
