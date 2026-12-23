import { findActiveSegment, type VoiceSegment } from "@/lib/voice";
import { VoiceFollow } from "./follow";

/**
 * Voiceover narration for a birthday wish letter.
 *
 * One `HTMLAudioElement` that narrates the letter, plus the bits of state
 * the read-along UI needs: status, current time (published at ~15 Hz while
 * playing), duration, the index of the phrase being spoken and a read-along
 * mute. A plain class with a subscribe/snapshot API read through
 * `useSyncExternalStore`; every value has its own getter so a component
 * re-renders only when what it reads changes.
 *
 * Browsers only let audio start inside a user gesture: `prime()` runs
 * synchronously in the envelope tap (it creates and `load()`s the element,
 * which unlocks it on iOS without a sound), and the narration itself starts
 * a moment later once the letter has unfolded. The element is never created
 * during render or on the server.
 */

export type VoiceStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

export interface VoiceSource {
  /** Already validated with `safeHttpUrl`; `null` switches the voice off. */
  url: string | null;
  /** Timed phrases in reading order (empty without subtitles). */
  segments: readonly VoiceSegment[];
  /** Shown until the file's metadata arrives (the end of the last cue), or 0. */
  fallbackDuration: number;
  /** Media Session title, e.g. the salutation. */
  title: string;
  /** Media Session artist: the sender. */
  artist: string;
  /** Media Session artwork, e.g. the portrait. */
  artwork: string | null;
}

export interface AutostartOptions {
  /** Pause after the reveal before the first word. */
  delayMs: number;
  /** Keep the page still this long after the voice starts (follow hold). */
  dwellMs: number;
}

const EMPTY_SOURCE: VoiceSource = {
  url: null,
  segments: [],
  fallbackDuration: 0,
  title: "",
  artist: "",
  artwork: null,
};

/** Buffering shorter than this never flashes a spinner. */
const LOADING_DELAY_MS = 250;
/** Time is published at about 15 Hz; the active phrase is published at once. */
const NOTIFY_INTERVAL_MS = 66;
/**
 * A phrase lit by a jump and left again this soon (e.g. a scrub that lands
 * just before a phrase boundary) is cleared at once too, never faded.
 */
const JUMP_SETTLE_MS = 500;
/**
 * A seek lights the phrase starting this soon after the target: a tap on a
 * phrase seeks a hair before it (so the first syllable is not clipped) and
 * must light the tapped phrase, not its predecessor. That phrase stays lit
 * until playback passes the target by this much — however long the target
 * takes to buffer (see `resolveActive`).
 */
const SEEK_LOOKAHEAD_S = 0.08;
/** A reported time this far before a seek's target still counts as "at" it (a seek may land a frame early). */
const SEEK_SNAP_S = 0.25;
const HAVE_METADATA = 1;
const HAVE_FUTURE_DATA = 3;

function isDomException(error: unknown, name: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name: unknown }).name === name
  );
}

function hasMediaSession(): boolean {
  return typeof navigator !== "undefined" && "mediaSession" in navigator;
}

function isDocumentHidden(): boolean {
  return typeof document !== "undefined" && document.visibilityState === "hidden";
}

/**
 * How a phrase's read-along marker looks: `"on"` while it is spoken, `"cut"`
 * when it lost the voice to a jump (its marker clears at once instead of
 * fading), `"off"` otherwise (including the gentle fade after a sequential
 * advance).
 */
export type PhraseMark = "on" | "cut" | "off";

export class VoiceEngine {
  /** Auto-scroll state of the read-along letter. Play, seek and replay re-engage it. */
  readonly follow = new VoiceFollow();

  private listeners = new Set<() => void>();
  private source: VoiceSource = EMPTY_SOURCE;
  private element: HTMLAudioElement | null = null;

  // Published snapshot
  private status: VoiceStatus = "idle";
  private time = 0;
  private active = -1;
  /** The last phrase that was lit (-1 after a seek to before / between phrases). */
  private lastLit = -1;
  /** A phrase whose marker may still be fading after a sequential advance. */
  private fadingId = -1;
  /** Phrases whose fade a jump cancelled (marker cleared at once). */
  private cutA = -1;
  private cutB = -1;
  private jumpedAt = Number.NEGATIVE_INFINITY;
  /** The last seek's target and the phrase it lit, held until playback passes the target. */
  private seekHold: { target: number; id: number } | null = null;
  private muted = false;
  private blocked = false;
  private metaDuration = 0;

  // Internals
  private wantPlaying = false;
  private resumeWhenVisible = false;
  private pendingSeek: number | null = null;
  private raf: number | null = null;
  private lastNotify = 0;
  private loadingTimer: ReturnType<typeof setTimeout> | null = null;
  private autostartTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * Settles the pending `autostart()` promise. Held from the call until the
   * voice is asked to play — through the delay and, if the tab was hidden
   * meanwhile, until it is visible again.
   */
  private autostartResolve: ((started: boolean) => void) | null = null;
  private autostartDwellMs = 0;
  /** Follow hold to (re)start when playback really starts (autostart's hero dwell). */
  private dwellOnStart: number | null = null;
  private playToken = 0;
  private warned = false;
  private mediaSessionBound = false;

  /* ---------------------------- store API ---------------------------- */

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getStatus = (): VoiceStatus => this.status;
  /** Seconds; published at ~15 Hz while playing. */
  getTime = (): number => this.time;
  /** The file's duration once known, else the end of the last subtitle, else 0. */
  getDuration = (): number => (this.metaDuration > 0 ? this.metaDuration : this.source.fallbackDuration);
  /** Index of the phrase being spoken, or -1. */
  getActive = (): number => this.active;
  /** How phrase `id`'s marker should look; see `PhraseMark`. */
  getPhraseMark = (id: number): PhraseMark => {
    if (id === this.active) return "on";
    return id >= 0 && (id === this.cutA || id === this.cutB) ? "cut" : "off";
  };
  isMuted = (): boolean => this.muted;
  /** The browser refused to start the voice without a tap (autoplay policy). */
  isBlocked = (): boolean => this.blocked;

  private notify(): void {
    for (const listener of this.listeners) listener();
  }

  /**
   * Move the marker to `next`. A `jump` (seek, replay, a new source) — or a
   * natural change that is not the next phrase, or that comes within
   * `JUMP_SETTLE_MS` of a jump — clears the outgoing phrase, and any still
   * fading, at once; a sequential advance lets it fade.
   */
  private setActive(next: number, jump: boolean): void {
    const previous = this.active;
    if (next === previous) {
      if (jump) this.lastLit = next;
      return;
    }
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const last = this.lastLit;
    const isJump =
      jump ||
      (next >= 0 && last >= 0 && next !== last + 1 && next !== last) ||
      (previous >= 0 && now - this.jumpedAt < JUMP_SETTLE_MS);
    if (jump) this.jumpedAt = now;
    if (isJump) {
      this.cutA = previous;
      this.cutB = this.fadingId;
      this.fadingId = -1;
    } else {
      this.cutA = -1;
      this.cutB = -1;
      if (previous >= 0) this.fadingId = previous;
    }
    this.active = next;
    if (next >= 0 || jump) this.lastLit = next;
  }

  /**
   * The phrase to light at `time`. Until playback passes a seek's target by
   * `SEEK_LOOKAHEAD_S`, the phrase that seek lit stays lit — while the target
   * buffers, too — so a tap that seeks a hair before its phrase never lights
   * the predecessor (or, before the first phrase, nothing) in between.
   */
  private resolveActive(time: number): number {
    const hold = this.seekHold;
    if (hold !== null) {
      if (time >= hold.target - SEEK_SNAP_S && time < hold.target + SEEK_LOOKAHEAD_S) return hold.id;
      // Played past the target, or the seek landed somewhere else entirely.
      this.seekHold = null;
    }
    return findActiveSegment(this.source.segments, time);
  }

  private setStatus(status: VoiceStatus): void {
    if (this.status === status) return;
    this.status = status;
    if (status === "playing") this.blocked = false;
    this.syncPlaybackState();
    this.notify();
  }

  /* --------------------------- configuration -------------------------- */

  /** Point the engine at a recording and its timed phrases. A new URL resets playback. */
  configure(source: VoiceSource): void {
    const urlChanged = source.url !== this.source.url;
    const segmentsChanged = source.segments !== this.source.segments;
    this.source = source;
    if (urlChanged) {
      this.seekHold = null;
      this.cancelAutostart();
      this.teardownElement();
      this.wantPlaying = false;
      this.resumeWhenVisible = false;
      this.pendingSeek = null;
      this.status = "idle";
      this.dwellOnStart = null;
      this.time = 0;
      this.setActive(-1, true);
      this.metaDuration = 0;
      this.blocked = false;
      this.follow.reset();
    } else {
      // Same recording (e.g. the studio preview after an edit): keep a held
      // seek, looking its phrase up again if the phrases themselves changed.
      const hold = this.seekHold;
      if (hold !== null && segmentsChanged) {
        this.seekHold = { target: hold.target, id: findActiveSegment(source.segments, hold.target + SEEK_LOOKAHEAD_S) };
      }
      this.setActive(this.status === "ended" ? -1 : this.resolveActive(this.time), true);
    }
    if (this.mediaSessionBound) this.syncMetadata();
    this.notify();
  }

  /* ----------------------------- controls ---------------------------- */

  /**
   * Create and `load()` the audio element. Call synchronously inside the
   * user gesture that will later start the voice (the envelope tap).
   */
  prime(): void {
    this.ensureElement();
  }

  /**
   * Start after `delayMs`, holding the follow-scroll for `dwellMs` from the
   * moment the voice really starts. Never starts in a hidden tab: if the tab
   * is hidden when the delay ends (or hides during it), the start waits until
   * the tab is visible again and the promise stays pending until then.
   * Resolves `false` when autoplay is refused or the start is cancelled.
   */
  autostart({ delayMs, dwellMs }: AutostartOptions): Promise<boolean> {
    this.cancelAutostart();
    return new Promise<boolean>((resolve) => {
      this.autostartResolve = resolve;
      this.autostartDwellMs = dwellMs;
      this.autostartTimer = setTimeout(() => {
        this.autostartTimer = null;
        if (isDocumentHidden() && this.source.url && !this.wantPlaying) {
          // Narrate only to someone who can hear it: wait for the tab to come back.
          this.resumeWhenVisible = true;
          return;
        }
        this.runAutostart();
      }, delayMs);
    });
  }

  /** The delay is over and the tab is visible: start (or settle) the pending autostart. */
  private runAutostart(): void {
    const resolve = this.autostartResolve;
    this.autostartResolve = null;
    if (!resolve) return;
    if (!this.source.url) {
      resolve(false);
      return;
    }
    // Already started by hand in the meantime: leave it, and the page, alone.
    if (this.wantPlaying) {
      resolve(true);
      return;
    }
    const dwellMs = this.autostartDwellMs;
    // Hold now so nothing scrolls while the file buffers; restarted on the first "playing".
    this.follow.hold(dwellMs);
    this.dwellOnStart = dwellMs;
    this.startPlayback().then(
      (started) => {
        // Hidden while it buffered: setHidden keeps the dwell for the resume.
        if (!started && !this.resumeWhenVisible) this.dwellOnStart = null;
        resolve(started);
      },
      () => {
        if (!this.resumeWhenVisible) this.dwellOnStart = null;
        resolve(false);
      },
    );
  }

  /** An autostart waiting only for the tab to become visible (its delay is over). */
  private get autostartDeferred(): boolean {
    return this.autostartResolve !== null && this.autostartTimer === null;
  }

  private cancelAutostart(): void {
    if (this.autostartTimer !== null) clearTimeout(this.autostartTimer);
    this.autostartTimer = null;
    const resolve = this.autostartResolve;
    this.autostartResolve = null;
    resolve?.(false);
  }

  /**
   * Play (or resume). Resolves `true` once audio is running, `false` when it
   * could not start. An autoplay refusal (`NotAllowedError`) leaves the
   * status `"paused"` and sets `isBlocked()`, never `"error"`.
   */
  play = (): Promise<boolean> => {
    // Started by hand (e.g. the Media Session) while an autostart waits for
    // the tab: this start replaces it and settles its promise.
    let resolve: ((started: boolean) => void) | null = null;
    if (this.autostartDeferred) {
      resolve = this.autostartResolve;
      this.autostartResolve = null;
    }
    const result = this.startPlayback();
    if (resolve) {
      const settle = resolve;
      result.then(settle, () => settle(false));
    }
    return result;
  };

  private startPlayback = async (): Promise<boolean> => {
    if (this.status === "error") {
      // A fresh element gets a fresh attempt at the file.
      this.teardownElement();
      this.status = "idle";
    }
    const element = this.ensureElement();
    if (!element) return false;

    this.follow.engage();
    this.resumeWhenVisible = false;
    if (this.status === "ended") {
      this.applySeek(element, 0);
      this.time = 0;
    }
    this.wantPlaying = true;
    this.armLoading();

    const token = ++this.playToken;
    try {
      await element.play();
    } catch (error: unknown) {
      if (token !== this.playToken || this.element !== element) return false;
      this.clearLoading();
      this.wantPlaying = false;
      if (isDomException(error, "NotAllowedError")) {
        this.blocked = true;
        if (this.status === "idle" || this.status === "loading") this.status = "paused";
        this.syncPlaybackState();
        this.notify();
        return false;
      }
      // Interrupted by pause() or a new source: whoever interrupted set the status.
      if (isDomException(error, "AbortError")) return false;
      this.fail(error);
      return false;
    }
    if (token !== this.playToken || this.element !== element) return !element.paused;
    if (!element.paused && this.wantPlaying) this.onPlaying();
    return !element.paused;
  };

  /** Pause and keep the position. */
  pause = (): void => {
    this.cancelAutostart();
    this.wantPlaying = false;
    this.resumeWhenVisible = false;
    this.dwellOnStart = null;
    this.clearLoading();
    const element = this.element;
    if (element && !element.paused) element.pause();
    this.stopLoop();
    if (element) this.readTime(element);
    if (this.status === "playing" || this.status === "loading") this.setStatus("paused");
    else this.notify();
  };

  toggle = (): void => {
    if (this.wantPlaying) this.pause();
    else void this.play();
  };

  /** Jump to `time` seconds; keeps playing/paused unless `play` is set. Re-engages follow. */
  seek = (time: number, options: { play?: boolean } = {}): void => {
    const element = this.ensureElement();
    if (!element) return;
    const duration = this.getDuration();
    const target = Math.max(0, duration > 0 ? Math.min(time, duration) : time);
    this.follow.engage();
    this.dwellOnStart = null;
    this.applySeek(element, target);
    this.time = target;
    const id = findActiveSegment(this.source.segments, target + SEEK_LOOKAHEAD_S);
    this.seekHold = { target, id };
    this.setActive(id, true);
    if (this.status === "ended") this.status = "paused";
    this.syncPosition();
    this.notify();
    if (options.play && !this.wantPlaying) void this.play();
  };

  /** From the very beginning. */
  replay = (): void => {
    this.seek(0, { play: true });
  };

  /** Read-along mode: the narration keeps running silently and the marker keeps moving. */
  setMuted = (muted: boolean): void => {
    if (this.muted === muted) return;
    this.muted = muted;
    if (this.element) this.element.muted = muted;
    this.notify();
  };

  /**
   * Pause while the tab is hidden; resume on return only if it was playing.
   * An autostart still in its delay waits for the tab to come back too.
   */
  setHidden(hidden: boolean): void {
    if (hidden) {
      if (this.wantPlaying) {
        // An autostart's dwell that has not begun yet survives the pause.
        const dwell = this.dwellOnStart;
        this.pause();
        this.dwellOnStart = dwell;
        this.resumeWhenVisible = true;
      } else if (this.autostartTimer !== null) {
        clearTimeout(this.autostartTimer);
        this.autostartTimer = null;
        this.resumeWhenVisible = true;
      }
    } else if (this.resumeWhenVisible) {
      this.resumeWhenVisible = false;
      if (this.autostartDeferred) this.runAutostart();
      else void this.play();
    }
  }

  /** Pause, drop the file and release everything. The engine stays reusable. */
  dispose(): void {
    this.cancelAutostart();
    this.wantPlaying = false;
    this.resumeWhenVisible = false;
    this.pendingSeek = null;
    this.teardownElement();
    this.unbindMediaSession();
    this.follow.reset();
    this.dwellOnStart = null;
    this.seekHold = null;
    this.status = "idle";
    this.time = 0;
    this.setActive(-1, true);
    this.metaDuration = 0;
    this.blocked = false;
    this.notify();
  }

  /* ------------------------------ element ----------------------------- */

  private ensureElement(): HTMLAudioElement | null {
    if (this.element) return this.element;
    const url = this.source.url;
    if (!url || typeof window === "undefined" || typeof Audio === "undefined") return null;

    const element = new Audio();
    element.preload = "auto";
    // Never hand the narration to a fullscreen player on iOS.
    element.setAttribute("playsinline", "");
    element.setAttribute("webkit-playsinline", "");
    element.muted = this.muted;
    element.addEventListener("playing", this.handlePlaying);
    element.addEventListener("pause", this.handlePause);
    element.addEventListener("waiting", this.handleWaiting);
    element.addEventListener("stalled", this.handleWaiting);
    element.addEventListener("timeupdate", this.handleTimeUpdate);
    element.addEventListener("seeked", this.handleTimeUpdate);
    element.addEventListener("loadedmetadata", this.handleMetadata);
    element.addEventListener("durationchange", this.handleMetadata);
    element.addEventListener("ended", this.handleEnded);
    element.addEventListener("error", this.handleError);
    element.src = url;
    element.load();
    this.element = element;
    return element;
  }

  private teardownElement(): void {
    this.stopLoop();
    this.clearLoading();
    this.playToken += 1;
    const element = this.element;
    if (!element) return;
    this.element = null;
    element.removeEventListener("playing", this.handlePlaying);
    element.removeEventListener("pause", this.handlePause);
    element.removeEventListener("waiting", this.handleWaiting);
    element.removeEventListener("stalled", this.handleWaiting);
    element.removeEventListener("timeupdate", this.handleTimeUpdate);
    element.removeEventListener("seeked", this.handleTimeUpdate);
    element.removeEventListener("loadedmetadata", this.handleMetadata);
    element.removeEventListener("durationchange", this.handleMetadata);
    element.removeEventListener("ended", this.handleEnded);
    element.removeEventListener("error", this.handleError);
    element.pause();
    element.removeAttribute("src");
    element.load();
  }

  private applySeek(element: HTMLAudioElement, time: number): void {
    if (element.readyState >= HAVE_METADATA) {
      this.pendingSeek = null;
      try {
        element.currentTime = time;
      } catch {
        this.pendingSeek = time;
      }
    } else {
      this.pendingSeek = time;
    }
  }

  private handlePlaying = (): void => {
    if (!this.wantPlaying) {
      this.element?.pause();
      return;
    }
    this.onPlaying();
  };

  private onPlaying(): void {
    this.clearLoading();
    if (this.dwellOnStart !== null) {
      // The hero dwell counts from the first word actually heard.
      this.follow.hold(this.dwellOnStart);
      this.dwellOnStart = null;
    }
    this.bindMediaSession();
    this.setStatus("playing");
    this.startLoop();
  }

  private handlePause = (): void => {
    const element = this.element;
    if (!element) return;
    this.stopLoop();
    this.clearLoading();
    this.readTime(element);
    if (this.status === "ended" || this.status === "error") return;
    // Paused from outside (OS interruption, headphones unplugged, Media Session): follow it.
    this.wantPlaying = false;
    if (this.status === "playing" || this.status === "loading") this.setStatus("paused");
    else this.notify();
  };

  private handleWaiting = (): void => {
    if (this.wantPlaying) this.armLoading();
  };

  private handleTimeUpdate = (): void => {
    const element = this.element;
    if (!element || this.raf !== null) return;
    if (this.status === "ended") return;
    this.readTime(element);
    this.syncPosition();
    this.notify();
  };

  private handleMetadata = (): void => {
    const element = this.element;
    if (!element) return;
    const duration = element.duration;
    this.metaDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    if (this.pendingSeek !== null && element.readyState >= HAVE_METADATA) {
      const target = this.pendingSeek;
      this.pendingSeek = null;
      try {
        element.currentTime = target;
      } catch {
        // Not seekable yet; playback starts from the beginning.
      }
    }
    this.syncPosition();
    this.notify();
  };

  private handleEnded = (): void => {
    this.wantPlaying = false;
    this.stopLoop();
    this.clearLoading();
    this.time = this.getDuration();
    this.seekHold = null;
    this.setActive(-1, false);
    this.setStatus("ended");
  };

  private handleError = (): void => {
    const element = this.element;
    this.fail(element?.error ?? null);
  };

  private fail(error: unknown): void {
    this.wantPlaying = false;
    this.stopLoop();
    this.clearLoading();
    if (!this.warned) {
      this.warned = true;
      console.warn("[voice] The voiceover could not be played.", this.source.url, error);
    }
    this.setStatus("error");
  }

  /* ------------------------------ timing ------------------------------ */

  private armLoading(): void {
    if (this.loadingTimer !== null) return;
    this.loadingTimer = setTimeout(() => {
      this.loadingTimer = null;
      const element = this.element;
      if (!element || !this.wantPlaying) return;
      if (this.status === "playing" && element.readyState >= HAVE_FUTURE_DATA) return;
      this.setStatus("loading");
    }, LOADING_DELAY_MS);
  }

  private clearLoading(): void {
    if (this.loadingTimer !== null) clearTimeout(this.loadingTimer);
    this.loadingTimer = null;
  }

  private readTime(element: HTMLAudioElement): void {
    const time = this.pendingSeek ?? element.currentTime;
    this.time = Number.isFinite(time) ? time : 0;
    this.setActive(this.resolveActive(this.time), false);
  }

  private startLoop(): void {
    if (this.raf !== null || typeof requestAnimationFrame === "undefined") return;
    this.lastNotify = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  private tick = (now: number): void => {
    const element = this.element;
    if (!element) {
      this.raf = null;
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
    const time = element.currentTime;
    let urgent = false;
    if (this.status === "loading" && !element.paused && time > this.time + 0.01) {
      // Buffering recovered without a fresh "playing" event (e.g. after "stalled").
      this.status = "playing";
      this.syncPlaybackState();
      urgent = true;
    }
    const active = this.resolveActive(time);
    if (active !== this.active) urgent = true;
    if (urgent || now - this.lastNotify >= NOTIFY_INTERVAL_MS) {
      this.lastNotify = now;
      this.time = time;
      this.setActive(active, false);
      this.notify();
    }
  };

  /* --------------------------- Media Session -------------------------- */

  private bindMediaSession(): void {
    if (!hasMediaSession()) return;
    this.syncMetadata();
    if (this.mediaSessionBound) return;
    this.mediaSessionBound = true;
    const session = navigator.mediaSession;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => void this.play()],
      ["pause", () => this.pause()],
      [
        "seekto",
        (details) => {
          if (typeof details.seekTime === "number") this.seek(details.seekTime);
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Action not supported by this browser.
      }
    }
  }

  private unbindMediaSession(): void {
    if (!this.mediaSessionBound || !hasMediaSession()) return;
    this.mediaSessionBound = false;
    const session = navigator.mediaSession;
    for (const action of ["play", "pause", "seekto"] as const) {
      try {
        session.setActionHandler(action, null);
      } catch {
        // Ignore.
      }
    }
    try {
      session.metadata = null;
      session.playbackState = "none";
    } catch {
      // Ignore.
    }
  }

  private syncMetadata(): void {
    if (!hasMediaSession() || typeof MediaMetadata === "undefined") return;
    const { title, artist, artwork } = this.source;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || "একটি চিঠি",
        artist,
        artwork: artwork ? [{ src: artwork }] : [],
      });
    } catch {
      // Ignore.
    }
  }

  private syncPlaybackState(): void {
    if (!this.mediaSessionBound || !hasMediaSession()) return;
    try {
      navigator.mediaSession.playbackState =
        this.status === "playing" || this.status === "loading" ? "playing" : "paused";
    } catch {
      // Ignore.
    }
  }

  private syncPosition(): void {
    if (!this.mediaSessionBound || !hasMediaSession()) return;
    const duration = this.getDuration();
    if (!(duration > 0) || typeof navigator.mediaSession.setPositionState !== "function") return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.min(this.time, duration),
        playbackRate: 1,
      });
    } catch {
      // Ignore.
    }
  }
}
