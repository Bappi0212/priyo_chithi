import { getMelody, type Melody, type MelodyPreset } from "./melodies";

/**
 * Ambient music for invitation pages.
 *
 * Two sources behind one switch:
 * - `file`  — a looped `HTMLAudioElement` for an admin-provided URL, faded
 *             in and out by stepping its volume;
 * - `synth` — a Web Audio music box that plays one of the arrangements in
 *             `melodies.ts` with look-ahead scheduling.
 *
 * A file that fails to load falls back to the synthesiser. Browsers only
 * allow audio to start inside a user gesture, so `start()` must be called
 * synchronously from a click / key handler; everything it needs (the
 * `AudioContext`, the `<audio>` element) is created there.
 *
 * The engine is a plain object with a tiny subscribe/snapshot API so React
 * can read `playing` through `useSyncExternalStore`.
 */

export interface AmbientSource {
  /** Already validated with `safeHttpUrl`, or `null` for the synthesiser. */
  url: string | null;
  preset: MelodyPreset;
}

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const legacy = (window as Window & { webkitAudioContext?: AudioContextConstructor })
    .webkitAudioContext;
  return window.AudioContext ?? legacy ?? null;
}

/** Whether this browser can play anything at all (Web Audio or `<audio>`). */
export function isAudioSupported(): boolean {
  return getAudioContextConstructor() !== null || typeof Audio !== "undefined";
}

/** Whether the synthesiser can run. */
export function isSynthSupported(): boolean {
  return getAudioContextConstructor() !== null;
}

const MASTER_LEVEL = 0.12;
const FILE_LEVEL = 0.7;
const FADE_IN_S = 1.6;
const FADE_OUT_S = 0.5;
const LOOK_AHEAD_S = 0.25;
const TICK_MS = 40;

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

interface Overtone {
  type: OscillatorType;
  ratio: number;
  level: number;
  /** Fraction of the note's decay this partial rings for. */
  decay: number;
}

/* A soft bell / music-box tine: a sine fundamental, a triangle for body and a quickly fading upper shimmer. */
const PARTIALS: readonly Overtone[] = [
  { type: "sine", ratio: 1, level: 1, decay: 1 },
  { type: "triangle", ratio: 1, level: 0.2, decay: 0.7 },
  { type: "sine", ratio: 2, level: 0.16, decay: 0.45 },
  { type: "sine", ratio: 4.01, level: 0.05, decay: 0.18 },
];

export class AmbientEngine {
  private listeners = new Set<() => void>();
  private playing = false;
  private source: AmbientSource = { url: null, preset: "wedding" };
  private fileFailed = false;
  private resumeWhenVisible = false;

  // Web Audio
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private melody: Melody | null = null;
  private scheduler: ReturnType<typeof setInterval> | null = null;
  private nextIndex = 0;
  private loopStart = 0;
  private suspendTimer: ReturnType<typeof setTimeout> | null = null;

  // <audio>
  private element: HTMLAudioElement | null = null;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  /* ---------------------------- store API ---------------------------- */

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  isPlaying = (): boolean => this.playing;

  private setPlaying(value: boolean): void {
    if (this.playing === value) return;
    this.playing = value;
    for (const listener of this.listeners) listener();
  }

  /* ----------------------------- controls ---------------------------- */

  /** Start playback. Call synchronously inside a user gesture. Never throws. */
  start(source: AmbientSource): void {
    this.resumeWhenVisible = false;
    if (this.playing) return;
    if (source.url !== this.source.url) this.fileFailed = false;
    this.source = source;
    this.setPlaying(true);
    try {
      if (source.url && !this.fileFailed) this.startFile(source.url);
      else this.startSynth();
    } catch {
      this.halt();
      this.setPlaying(false);
    }
  }

  /** Fade out and pause. The audio context is suspended, not closed, so a later start is instant. */
  stop(): void {
    this.resumeWhenVisible = false;
    if (!this.playing) return;
    this.setPlaying(false);
    this.halt();
  }

  toggle(source: AmbientSource): void {
    if (this.playing) this.stop();
    else this.start(source);
  }

  /** Pause while the tab is hidden; resume on return only if it was playing. */
  setHidden(hidden: boolean): void {
    if (hidden) {
      if (this.playing) {
        this.stop();
        this.resumeWhenVisible = true;
      }
    } else if (this.resumeWhenVisible) {
      this.resumeWhenVisible = false;
      this.start(this.source);
    }
  }

  /** Stop everything and release the audio context and element. The engine stays reusable. */
  dispose(): void {
    this.resumeWhenVisible = false;
    this.setPlaying(false);
    this.clearTimers();
    this.teardownElement();
    this.bus?.disconnect();
    this.bus = null;
    this.master = null;
    const context = this.context;
    this.context = null;
    if (context && context.state !== "closed") {
      context.close().catch(() => undefined);
    }
  }

  /* ------------------------------ internals --------------------------- */

  private halt(): void {
    this.stopSynth();
    this.stopFile();
  }

  private clearTimers(): void {
    if (this.scheduler !== null) clearInterval(this.scheduler);
    if (this.suspendTimer !== null) clearTimeout(this.suspendTimer);
    if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
    this.scheduler = null;
    this.suspendTimer = null;
    this.fadeTimer = null;
  }

  /** Create (or resume) the context — inside the gesture, which is what unlocks it. */
  private ensureContext(): AudioContext | null {
    if (this.suspendTimer !== null) {
      clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (!this.context || this.context.state === "closed") {
      const Constructor = getAudioContextConstructor();
      if (!Constructor) return null;
      const context = new Constructor();
      const master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      this.context = context;
      this.master = master;
    }
    if (this.context.state === "suspended") {
      this.context.resume().catch(() => undefined);
    }
    return this.context;
  }

  private startSynth(): void {
    const context = this.ensureContext();
    const master = this.master;
    if (!context || !master) {
      this.setPlaying(false);
      return;
    }

    // A fresh bus per session: notes still queued from a previous session are cut off with the old bus.
    this.bus?.disconnect();
    const bus = context.createGain();
    bus.gain.value = 1;
    bus.connect(master);
    this.connectRoom(context, bus, master);
    this.bus = bus;

    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(MASTER_LEVEL, now + FADE_IN_S);

    this.melody = getMelody(this.source.preset);
    this.nextIndex = 0;
    this.loopStart = now + 0.12;
    if (this.scheduler !== null) clearInterval(this.scheduler);
    this.schedule();
    this.scheduler = setInterval(() => this.schedule(), TICK_MS);
  }

  /** A gentle feedback-delay "room" with darkening repeats. */
  private connectRoom(context: AudioContext, input: AudioNode, output: AudioNode): void {
    const delay = context.createDelay(1);
    delay.delayTime.value = 0.34;
    const tone = context.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2200;
    const feedback = context.createGain();
    feedback.gain.value = 0.32;
    const wet = context.createGain();
    wet.gain.value = 0.26;

    input.connect(delay);
    delay.connect(tone);
    tone.connect(feedback);
    feedback.connect(delay);
    tone.connect(wet);
    wet.connect(output);
  }

  /** Queue every note that starts within the look-ahead window. */
  private schedule(): void {
    const context = this.context;
    const bus = this.bus;
    const melody = this.melody;
    if (!context || !bus || !melody || melody.notes.length === 0) return;

    const secondsPerBeat = 60 / melody.bpm;
    const horizon = context.currentTime + LOOK_AHEAD_S;
    // Guard against a long-suspended clock: never queue more than one loop per tick.
    for (let guard = 0; guard < melody.notes.length; guard += 1) {
      const [beat, midi, beats, velocity] = melody.notes[this.nextIndex];
      const time = this.loopStart + beat * secondsPerBeat;
      if (time >= horizon) break;
      if (time >= context.currentTime - 0.05) {
        this.playNote(context, bus, time, midi, beats * secondsPerBeat, velocity);
      }
      this.nextIndex += 1;
      if (this.nextIndex >= melody.notes.length) {
        this.nextIndex = 0;
        this.loopStart += melody.loopBeats * secondsPerBeat;
      }
    }
  }

  private playNote(
    context: AudioContext,
    output: AudioNode,
    time: number,
    midi: number,
    seconds: number,
    velocity: number,
  ): void {
    const frequency = midiToHz(midi);
    // Low notes ring longer; every note rings past its written length like a struck tine.
    const decay = Math.min(4.2, Math.max(1.2, seconds * 1.8 + (midi < 60 ? 1.2 : 0.4)));

    let destination: AudioNode = output;
    if (typeof context.createStereoPanner === "function") {
      const panner = context.createStereoPanner();
      // Spread the keyboard across the stereo field: low on the left, high on the right.
      panner.pan.value = Math.max(-0.45, Math.min(0.45, (midi - 68) / 28));
      panner.connect(output);
      destination = panner;
    }

    for (const partial of PARTIALS) {
      const partialFrequency = frequency * partial.ratio;
      if (partialFrequency > 12000) continue;
      const oscillator = context.createOscillator();
      oscillator.type = partial.type;
      oscillator.frequency.value = partialFrequency;
      const envelope = context.createGain();
      const peak = Math.max(0.0002, velocity * partial.level);
      const end = time + decay * partial.decay;
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(peak, time + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(envelope);
      envelope.connect(destination);
      oscillator.start(time);
      oscillator.stop(end + 0.05);
    }
  }

  private stopSynth(): void {
    if (this.scheduler !== null) {
      clearInterval(this.scheduler);
      this.scheduler = null;
    }
    const context = this.context;
    const master = this.master;
    if (!context || !master || context.state === "closed") return;

    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);

    if (this.suspendTimer !== null) clearTimeout(this.suspendTimer);
    this.suspendTimer = setTimeout(() => {
      this.suspendTimer = null;
      if (this.playing) return;
      this.bus?.disconnect();
      this.bus = null;
      if (this.context && this.context.state === "running") {
        this.context.suspend().catch(() => undefined);
      }
    }, FADE_OUT_S * 1000 + 80);
  }

  private startFile(url: string): void {
    // Unlock Web Audio in the same gesture so a failing file can fall back without another tap.
    const context = this.ensureContext();

    let element = this.element;
    if (!element || element.dataset.src !== url) {
      this.teardownElement();
      element = new Audio();
      element.loop = true;
      element.preload = "auto";
      element.dataset.src = url;
      element.addEventListener("error", this.handleFileError);
      element.src = url;
      this.element = element;
    }

    element.volume = 0;
    const attempt = element.play();
    this.fadeElement(FILE_LEVEL, FADE_IN_S);
    attempt
      .then(() => {
        // The file plays: the unlocked context is not needed right now.
        if (context && context.state === "running" && !this.bus) {
          context.suspend().catch(() => undefined);
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          this.stop();
          return;
        }
        if (error instanceof DOMException && error.name === "AbortError") return;
        this.handleFileError();
      });
  }

  private handleFileError = (): void => {
    if (this.fileFailed) return;
    this.fileFailed = true;
    this.teardownElement();
    if (this.playing) {
      try {
        this.startSynth();
      } catch {
        this.setPlaying(false);
      }
    }
  };

  private fadeElement(target: number, seconds: number, then?: () => void): void {
    const element = this.element;
    if (!element) return;
    if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
    const steps = Math.max(1, Math.round((seconds * 1000) / 50));
    const from = element.volume;
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step += 1;
      const progress = Math.min(1, step / steps);
      try {
        element.volume = from + (target - from) * progress;
      } catch {
        // Some mobile browsers expose a read-only volume; the fade is cosmetic.
      }
      if (progress >= 1) {
        if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        then?.();
      }
    }, 50);
  }

  private stopFile(): void {
    const element = this.element;
    if (!element) return;
    this.fadeElement(0, FADE_OUT_S, () => {
      if (!this.playing) element.pause();
    });
  }

  private teardownElement(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const element = this.element;
    if (!element) return;
    this.element = null;
    element.removeEventListener("error", this.handleFileError);
    element.pause();
    element.removeAttribute("src");
    element.load();
  }
}
