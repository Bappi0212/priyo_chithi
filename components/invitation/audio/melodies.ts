/**
 * Loopable music-box arrangements for the ambient synthesiser.
 *
 * Every note is `[beat, midi, beats, velocity]`, with beats counted in
 * quarter notes from the start of the loop. Each loop ends exactly where its
 * first note begins again, so repetition is seamless.
 */

export type MelodyPreset = "wedding" | "birthday" | "wish";

/** `[beat, midi, durationInBeats, velocity 0–1]` */
export type MelodyNote = readonly [number, number, number, number];

export interface Melody {
  bpm: number;
  /** Loop length in quarter-note beats. */
  loopBeats: number;
  notes: readonly MelodyNote[];
}

/*
 * Wedding — a calm, lyrical phrase in the colour of raga Yaman
 * (Sa Re Ga Ma♯ Pa Dha Ni, Sa = C5). It opens on the raga's signature
 * "Ni Re Ga, Re Sa", climbs through Ga Ma♯ Dha Ni to the upper Sa, settles
 * back down "Pa Ma♯ Ga Re" and rests on Sa, which leads straight into the
 * opening Ni of the next pass. A soft Sa–Pa drone marks every half phrase.
 * 4/4, eight bars.
 */
const WEDDING: Melody = {
  bpm: 66,
  loopBeats: 32,
  notes: [
    // Bar 1 — Ni Re Ga · Re Sa
    [0, 71, 0.5, 0.5],
    [0.5, 74, 0.5, 0.5],
    [1, 76, 1, 0.6],
    [2, 74, 0.5, 0.48],
    [2.5, 72, 1.5, 0.55],
    // Bar 2 — Ni Re Ga Ma♯ Pa
    [4, 71, 0.5, 0.46],
    [4.5, 74, 0.5, 0.5],
    [5, 76, 0.5, 0.52],
    [5.5, 78, 0.5, 0.55],
    [6, 79, 2, 0.6],
    // Bar 3 — Ga Ma♯ Dha Ni Sa'
    [8, 76, 0.5, 0.5],
    [8.5, 78, 0.5, 0.52],
    [9, 81, 1, 0.58],
    [10, 83, 0.5, 0.55],
    [10.5, 84, 1.5, 0.62],
    // Bar 4 — Ni Dha Pa · Ma♯ Ga
    [12, 83, 0.5, 0.5],
    [12.5, 81, 0.5, 0.5],
    [13, 79, 1, 0.55],
    [14, 78, 0.5, 0.48],
    [14.5, 76, 1.5, 0.55],
    // Bar 5 — Ma♯ Ga Re · Ga Re Sa
    [16, 78, 0.5, 0.5],
    [16.5, 76, 0.5, 0.5],
    [17, 74, 1, 0.55],
    [18, 76, 0.5, 0.48],
    [18.5, 74, 0.5, 0.46],
    [19, 72, 1, 0.52],
    // Bar 6 — Ni Dha Ni Re Ga
    [20, 71, 0.5, 0.46],
    [20.5, 69, 0.5, 0.44],
    [21, 71, 0.5, 0.48],
    [21.5, 74, 0.5, 0.5],
    [22, 76, 2, 0.58],
    // Bar 7 — Pa Ma♯ Ga Re Ga
    [24, 79, 1, 0.56],
    [25, 78, 0.5, 0.5],
    [25.5, 76, 0.5, 0.5],
    [26, 74, 1, 0.52],
    [27, 76, 1, 0.5],
    // Bar 8 — Re Ni Re Sa
    [28, 74, 0.5, 0.48],
    [28.5, 71, 0.5, 0.46],
    [29, 74, 0.5, 0.5],
    [29.5, 72, 2.5, 0.58],
    // Drone — low Sa on each half phrase, Pa between.
    [0, 48, 4, 0.3],
    [0, 60, 4, 0.16],
    [4, 55, 4, 0.22],
    [8, 48, 4, 0.3],
    [8, 60, 4, 0.16],
    [12, 55, 4, 0.22],
    [16, 48, 4, 0.3],
    [16, 60, 4, 0.16],
    [20, 55, 4, 0.22],
    [24, 48, 4, 0.3],
    [24, 60, 4, 0.16],
    [28, 55, 4, 0.22],
  ],
};

/*
 * Birthday — "Happy Birthday to You" (traditional, public domain) as a
 * music-box waltz in G major, 3/4. The loop starts on the "Hap-py" pickup;
 * the final "you" is held for a full bar followed by a breathing bar whose
 * last beat is the next pickup, so the meter never breaks.
 * Harmony: G | D7 | D7 | G | G7 | C | G–D7 | G.
 */
const BIRTHDAY: Melody = {
  bpm: 96,
  loopBeats: 27,
  notes: [
    // Hap-py birth-day to you
    [0, 74, 0.75, 0.5],
    [0.75, 74, 0.25, 0.42],
    [1, 76, 1, 0.58],
    [2, 74, 1, 0.55],
    [3, 79, 1, 0.58],
    [4, 78, 2, 0.6],
    // Hap-py birth-day to you
    [6, 74, 0.75, 0.5],
    [6.75, 74, 0.25, 0.42],
    [7, 76, 1, 0.58],
    [8, 74, 1, 0.55],
    [9, 81, 1, 0.6],
    [10, 79, 2, 0.6],
    // Hap-py birth-day dear [name]
    [12, 74, 0.75, 0.5],
    [12.75, 74, 0.25, 0.42],
    [13, 86, 1, 0.6],
    [14, 83, 1, 0.56],
    [15, 79, 1, 0.55],
    [16, 78, 1, 0.55],
    [17, 76, 1, 0.58],
    // Hap-py birth-day to you
    [18, 84, 0.75, 0.52],
    [18.75, 84, 0.25, 0.44],
    [19, 83, 1, 0.56],
    [20, 79, 1, 0.55],
    [21, 81, 1, 0.58],
    [22, 79, 3, 0.62],
    // Waltz accompaniment: bass on the downbeat, a soft dyad on beats 2 and 3.
    // Bar 1 (G)
    [1, 55, 1, 0.3],
    [2, 59, 1, 0.13],
    [2, 62, 1, 0.13],
    [3, 59, 1, 0.11],
    [3, 62, 1, 0.11],
    // Bar 2 (D7)
    [4, 50, 1, 0.3],
    [5, 60, 1, 0.13],
    [5, 66, 1, 0.13],
    [6, 60, 1, 0.1],
    [6, 66, 1, 0.1],
    // Bar 3 (D7)
    [7, 50, 1, 0.3],
    [8, 60, 1, 0.13],
    [8, 66, 1, 0.13],
    [9, 60, 1, 0.11],
    [9, 66, 1, 0.11],
    // Bar 4 (G)
    [10, 55, 1, 0.3],
    [11, 59, 1, 0.13],
    [11, 62, 1, 0.13],
    [12, 59, 1, 0.1],
    [12, 62, 1, 0.1],
    // Bar 5 (G7)
    [13, 55, 1, 0.3],
    [14, 59, 1, 0.13],
    [14, 65, 1, 0.13],
    [15, 59, 1, 0.11],
    [15, 65, 1, 0.11],
    // Bar 6 (C)
    [16, 48, 1, 0.3],
    [17, 60, 1, 0.13],
    [17, 64, 1, 0.13],
    [18, 60, 1, 0.1],
    [18, 64, 1, 0.1],
    // Bar 7 (G … D7)
    [19, 50, 1, 0.3],
    [20, 59, 1, 0.13],
    [20, 62, 1, 0.13],
    [21, 60, 1, 0.12],
    [21, 66, 1, 0.12],
    // Bar 8 (G) — held
    [22, 43, 3, 0.28],
    [22, 55, 3, 0.16],
    [23, 59, 1, 0.12],
    [23, 62, 1, 0.12],
    // Bar 9 — breath: a last rolled G chord ringing out.
    [25, 67, 2, 0.14],
    [25.25, 71, 2, 0.12],
    [25.5, 74, 1.5, 0.12],
  ],
};

/*
 * Wish — a tender lullaby in C major, 3/4. An antecedent phrase that rests
 * on D (a half cadence) answered by a consequent that comes home to C,
 * which falls back onto the opening G. Harmony:
 * C | Am | Fmaj7 | G || C | F | G | C.
 */
const WISH: Melody = {
  bpm: 72,
  loopBeats: 24,
  notes: [
    // Antecedent
    [0, 79, 2, 0.55],
    [2, 76, 1, 0.48],
    [3, 79, 1.5, 0.52],
    [4.5, 81, 0.5, 0.46],
    [5, 79, 1, 0.48],
    [6, 76, 2, 0.52],
    [8, 72, 1, 0.45],
    [9, 74, 3, 0.52],
    // Consequent
    [12, 74, 1, 0.48],
    [13, 76, 1, 0.5],
    [14, 79, 1, 0.52],
    [15, 81, 2, 0.56],
    [17, 84, 1, 0.5],
    [18, 79, 1, 0.5],
    [19, 76, 1, 0.48],
    [20, 74, 1, 0.46],
    [21, 72, 3, 0.55],
    // Accompaniment: bass on the downbeat, a hushed dyad on beat 2.
    [0, 48, 3, 0.28],
    [1, 64, 2, 0.11],
    [1, 67, 2, 0.11],
    [3, 45, 3, 0.26],
    [4, 60, 2, 0.11],
    [4, 64, 2, 0.11],
    [6, 41, 3, 0.26],
    [7, 57, 2, 0.11],
    [7, 64, 2, 0.11],
    [9, 43, 3, 0.26],
    [10, 59, 2, 0.11],
    [10, 62, 2, 0.11],
    [12, 48, 3, 0.28],
    [13, 64, 2, 0.11],
    [13, 67, 2, 0.11],
    [15, 41, 3, 0.26],
    [16, 57, 2, 0.11],
    [16, 60, 2, 0.11],
    [18, 43, 3, 0.26],
    [19, 59, 2, 0.11],
    [19, 62, 2, 0.11],
    [21, 48, 3, 0.28],
    [22, 64, 2, 0.11],
    [22, 67, 2, 0.11],
  ],
};

const MELODIES: Record<MelodyPreset, Melody> = {
  wedding: WEDDING,
  birthday: BIRTHDAY,
  wish: WISH,
};

/** The melody for a preset with its notes sorted by start time (the scheduler walks them in order). */
export function getMelody(preset: MelodyPreset): Melody {
  const melody = MELODIES[preset];
  return {
    ...melody,
    notes: [...melody.notes].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  };
}
