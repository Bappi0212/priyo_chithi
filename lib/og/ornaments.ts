import "server-only";

import {
  arc,
  crossing,
  cubicAt,
  cubicTo,
  f,
  leaf,
  mapCubic,
  mirrorX,
  petal,
  petalEdge,
  petalTip,
  polar,
  range,
  rotate,
  scallops,
  sweep,
  unit,
  volute,
  xy,
  type Cubic,
  type Point,
} from "@/components/ornaments/geometry";
import { seededRandom } from "@/lib/utils";
import { fillAttr, strokeAttr } from "./color";

/**
 * Vector ornaments for the share card, drawn as plain SVG strings.
 *
 * The alpona corner, petals and leaves are built with the same drafting
 * helpers as the site's React ornaments (components/ornaments/geometry), so
 * the card speaks the same visual language as the invitation pages.
 * Every corner is drawn for the top-left and mirrored for the other three.
 */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const dot = (point: Point, r: number) => `<circle cx="${f(point[0])}" cy="${f(point[1])}" r="${f(r)}"/>`;

/** `count` evenly spaced dots along a compass arc. */
function arcDots(radius: number, from: number, to: number, count: number, r: number): string {
  return range(count)
    .map((i) => dot(polar(radius, from + ((to - from) * i) / Math.max(1, count - 1)), r))
    .join("");
}

/* ------------------------------------------------------------------ *
 * Corners
 * ------------------------------------------------------------------ */

/** Reflection across the corner's diagonal: turns the top-edge creeper into the left-edge one. */
const ACROSS_DIAGONAL = "matrix(0 1 1 0 0 0)";

const ALPONA = (() => {
  const fan = [103, 135, 167];
  const fanEdge = petalEdge(8.5, 39, 5.6);
  const fanPetal = `${petal(8.5, 39, 5.6)}M0 -15V-29`;
  const behind = petalEdge(11, 45.5, 6.4);
  const behindTip = petalTip(
    behind,
    crossing(behind, mapCubic(mapCubic(fanEdge, mirrorX), (point) => rotate(point, 16))),
  );
  const rays: ReadonlyArray<readonly [number, number]> = [
    [105, 73],
    [120, 79],
    [135, 87],
    [150, 79],
    [165, 73],
  ];
  const ray = (tip: number) => `${petal(55, tip, 4.9, { belly: 0.92, point: 0.5 })}M0 -62.5V${-(tip - 9)}`;
  const a: Point = [55, 0];
  const b: Point = [80, 8.5];
  const c: Point = [102, 3.5];
  const d: Point = [121, 3.2];
  const creeper =
    `M${xy(a)}${sweep(a, 90, b, 108, 0.4)}${sweep(b, 108, c, 72, 0.4)}${sweep(c, 72, d, 98, 0.4)}` +
    volute(d, 98, 6.4, 6) +
    `M67 2.2${sweep([67, 2.2], 118, [74.5, 15.5], 178, 0.42)}` +
    volute([74.5, 15.5], 178, 4.3, 5, false) +
    leaf([90, 7.6], 148, 11.5, 2.5, 0.5) +
    leaf([109, 2.8], 142, 9, 2.1, 0.5);

  const lines =
    `<path d="${arc(6.5, 90, 180)}M0 0H55M0 0V55${arc(48.5, 90, 180)}${arc(55, 90, 180)}${scallops(55, 6, 6.4, 90, 180)}"/>` +
    fan.map((deg) => `<path d="${fanPetal}" transform="rotate(${deg})"/>`).join("") +
    `<path d="${behindTip}" transform="rotate(119)"/><path d="${behindTip}" transform="rotate(151)"/>` +
    rays.map(([deg, tip]) => `<path d="${ray(tip)}" transform="rotate(${deg})"/>`).join("") +
    `<path d="${creeper}"/><path d="${creeper}" transform="${ACROSS_DIAGONAL}"/>`;
  const beads = range(3).map((i) => dot([133 + i * 7.5, 0], 1.05)).join("");
  const dots =
    dot([0, 0], 2.2) +
    arcDots(51.75, 93.75, 176.25, 12, 0.8) +
    arcDots(58.6, 97.5, 172.5, 6, 1) +
    rays.map(([deg, tip]) => dot(polar(tip + 4.2, deg), 1.15)).join("") +
    beads +
    `<g transform="${ACROSS_DIAGONAL}">${beads}</g>`;
  return { lines, dots };
})();

/** Cubic from `a` (leaving along compass heading `ha`) to `b` (arriving along `hb`). */
function sweepCubic(a: Point, ha: number, b: Point, hb: number, tension = 0.45): Cubic {
  const reach = Math.hypot(b[0] - a[0], b[1] - a[1]) * tension;
  const [ax, ay] = unit(ha);
  const [bx, by] = unit(hb);
  return [a, [a[0] + ax * reach, a[1] + ay * reach], [b[0] - bx * reach, b[1] - by * reach], b];
}

/** Point and compass heading at parameter `t` of a cubic. */
function along(curve: Cubic, t: number): { at: Point; heading: number } {
  const p = cubicAt(...curve, Math.max(0, t - 0.01));
  const q = cubicAt(...curve, Math.min(1, t + 0.01));
  return { at: cubicAt(...curve, t), heading: (Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180) / Math.PI };
}

const FLORAL = (() => {
  const rise = sweepCubic([0, 138], 2, [20, 20], 45);
  const run = sweepCubic([20, 20], 45, [138, 0], 92);
  const stem = `M${xy(rise[0])}${cubicTo(rise)}${cubicTo(run)}`;
  // Leaves grow on the inner side of the stem, alternating their angle.
  const sprigs: Array<[Cubic, number, number, number]> = [
    [rise, 0.22, 58, 17],
    [rise, 0.45, 28, 13],
    [rise, 0.68, 62, 15],
    [run, 0.32, 58, 15],
    [run, 0.55, 28, 13],
    [run, 0.78, 62, 17],
  ];
  const leaves = sprigs
    .map(([curve, t, turn, length]) => {
      const { at, heading } = along(curve, t);
      return leaf(at, heading + turn, length, length * 0.22, 0.3);
    })
    .join("");
  const bud = (at: Point, deg: number) =>
    [-34, 0, 34]
      .map(
        (spread) =>
          `<path d="${petal(1, 11, 3.4, { belly: 0.5, point: 0.6 })}" transform="translate(${xy(at)}) rotate(${f(deg + spread)})"/>`,
      )
      .join("");
  const blossom = range(6)
    .map((i) => `<path d="${petal(3, 16, 5.6, { belly: 0.45, point: 0.35 })}" transform="translate(20 20) rotate(${i * 60 + 15})"/>`)
    .join("");
  return { stem, leaves, buds: bud(run[3], 92) + bud(rise[0], 182), blossom };
})();

const ROSE = (() => {
  const centre: Point = [40, 40];
  const outer = range(5)
    .map((i) => `<path d="${petal(6, 25, 10.5, { belly: 0.55, point: 0.15 })}" transform="translate(${xy(centre)}) rotate(${i * 72 + 20})"/>`)
    .join("");
  const inner = range(4)
    .map((i) => `<path d="${petal(3, 15, 7, { belly: 0.55, point: 0.1 })}" transform="translate(${xy(centre)}) rotate(${i * 90 + 55})"/>`)
    .join("");
  const spiral = `M${xy([40, 33])}${volute([40, 33], 90, 6.5, 6)}`;
  const stems =
    `M62 52${sweep([62, 52], 120, [118, 14], 70, 0.42)}${volute([118, 14], 70, 5, 5, false)}` +
    `M52 62${sweep([52, 62], 150, [14, 118], 200, 0.42)}${volute([14, 118], 200, 5, 5)}`;
  const leaves = [
    leaf([78, 40], 100, 22, 4.6, 0.3),
    leaf([98, 22], 60, 16, 3.6, -0.3),
    leaf([40, 78], 170, 22, 4.6, -0.3),
    leaf([22, 98], 210, 16, 3.6, 0.3),
  ].join("");
  return { outer, inner, spiral, stems, leaves };
})();

export type CornerKind = "alpona" | "floral" | "rose";

/** One corner ornament (drawn for the top-left) at `scale`, coloured with `color`. */
function cornerArt(kind: CornerKind, scale: number, color: string, soft: string): string {
  const width = f(1.15 / scale);
  if (kind === "alpona") {
    return (
      `<g fill="none" ${strokeAttr(color)} stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${ALPONA.lines}</g>` +
      `<g ${fillAttr(color)}>${ALPONA.dots}</g>`
    );
  }
  if (kind === "floral") {
    return (
      `<g ${fillAttr(soft, 0.28)} ${strokeAttr(color)} stroke-width="${width}" stroke-linejoin="round">${`<path d="${FLORAL.leaves}"/>`}${FLORAL.buds}${FLORAL.blossom}</g>` +
      `<path d="${FLORAL.stem}" fill="none" ${strokeAttr(color)} stroke-width="${width}" stroke-linecap="round"/>` +
      `<g ${fillAttr(color)}>${dot([20, 20], 3)}</g>`
    );
  }
  return (
    `<path d="${ROSE.stems}" fill="none" ${strokeAttr(color)} stroke-width="${width}" stroke-linecap="round"/>` +
    `<g ${fillAttr(soft, 0.3)} ${strokeAttr(color)} stroke-width="${width}" stroke-linejoin="round"><path d="${ROSE.leaves}"/></g>` +
    `<g ${fillAttr(soft, 0.22)} ${strokeAttr(color)} stroke-width="${width}" stroke-linejoin="round">${ROSE.outer}${ROSE.inner}</g>` +
    `<path d="${ROSE.spiral}" fill="none" ${strokeAttr(color)} stroke-width="${width}" stroke-linecap="round"/>`
  );
}

/** The same corner ornament in all four corners of `box`. */
export function corners(
  kind: CornerKind,
  box: Rect,
  options: { scale: number; color: string; soft: string; opacity?: number; only?: ReadonlyArray<"tl" | "tr" | "bl" | "br"> },
): string {
  const art = cornerArt(kind, options.scale, options.color, options.soft);
  const s = f(options.scale);
  const placements = {
    tl: `translate(${f(box.x)} ${f(box.y)}) scale(${s} ${s})`,
    tr: `translate(${f(box.x + box.width)} ${f(box.y)}) scale(-${s} ${s})`,
    bl: `translate(${f(box.x)} ${f(box.y + box.height)}) scale(${s} -${s})`,
    br: `translate(${f(box.x + box.width)} ${f(box.y + box.height)}) scale(-${s} -${s})`,
  } as const;
  const which = options.only ?? (["tl", "tr", "bl", "br"] as const);
  const opacity = options.opacity !== undefined ? ` opacity="${f(options.opacity)}"` : "";
  return `<g${opacity}>${which.map((key) => `<g transform="${placements[key]}">${art}</g>`).join("")}</g>`;
}

/* ------------------------------------------------------------------ *
 * Scatter: stars, confetti, petals
 * ------------------------------------------------------------------ */

function inside(point: Point, rect: Rect, pad = 0): boolean {
  return (
    point[0] > rect.x - pad &&
    point[0] < rect.x + rect.width + pad &&
    point[1] > rect.y - pad &&
    point[1] < rect.y + rect.height + pad
  );
}

/** Random points in `area`, outside every rectangle of `avoid`, at least `spacing` apart. */
function scatter(seed: number, count: number, area: Rect, avoid: Rect[], spacing: number): Point[] {
  const random = seededRandom(seed);
  const points: Point[] = [];
  for (let attempt = 0; attempt < count * 40 && points.length < count; attempt += 1) {
    const point: Point = [area.x + random() * area.width, area.y + random() * area.height];
    if (avoid.some((rect) => inside(point, rect))) continue;
    if (points.some((p) => Math.hypot(p[0] - point[0], p[1] - point[1]) < spacing)) continue;
    points.push(point);
  }
  return points;
}

/** Four-point sparkle centred on `at`. */
export function sparkle(at: Point, radius: number, waist = 0.18): string {
  const [x, y] = at;
  const w = radius * waist;
  return `<path d="M${f(x)} ${f(y - radius)}C${f(x + w * 0.4)} ${f(y - w)} ${f(x + w)} ${f(y - w * 0.4)} ${f(x + radius)} ${f(y)}C${f(x + w)} ${f(y + w * 0.4)} ${f(x + w * 0.4)} ${f(y + w)} ${f(x)} ${f(y + radius)}C${f(x - w * 0.4)} ${f(y + w)} ${f(x - w)} ${f(y + w * 0.4)} ${f(x - radius)} ${f(y)}C${f(x - w)} ${f(y - w * 0.4)} ${f(x - w * 0.4)} ${f(y - w)} ${f(x)} ${f(y - radius)}Z"/>`;
}

/** A night sky: fine dust, a few brighter stars and sparkles, kept clear of `avoid`. */
export function starField(seed: number, area: Rect, avoid: Rect[], color: string, soft: string): string {
  const random = seededRandom(seed + 7);
  const dust = scatter(seed, 120, area, avoid, 14)
    .map((point) => `<circle cx="${f(point[0])}" cy="${f(point[1])}" r="${f(0.6 + random() * 1.3)}" ${fillAttr(soft, 0.25 + random() * 0.5)}/>`)
    .join("");
  const sparkles = scatter(seed + 3, 9, area, avoid.map((rect) => ({ ...rect })), 90)
    .map((point, i) => `<g ${fillAttr(i % 3 === 0 ? soft : color, 0.65 + random() * 0.3)}>${sparkle(point, 7 + random() * 9)}</g>`)
    .join("");
  return dust + sparkles;
}

/** Paper confetti in the theme's confetti palette, kept clear of `avoid`. */
export function confetti(seed: number, area: Rect, avoid: Rect[], colors: readonly string[]): string {
  const random = seededRandom(seed + 11);
  return scatter(seed, 46, area, avoid, 30)
    .map((point, i) => {
      const color = colors[i % colors.length] ?? colors[0];
      const angle = Math.round(random() * 360);
      const [x, y] = point;
      const kind = i % 4;
      const opacity = 0.7 + random() * 0.25;
      if (kind === 0) return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3.5 + random() * 3.5)}" ${fillAttr(color, opacity)}/>`;
      if (kind === 1) {
        return `<rect x="${f(x - 4)}" y="${f(y - 8)}" width="8" height="16" rx="2" ${fillAttr(color, opacity)} transform="rotate(${angle} ${f(x)} ${f(y)})"/>`;
      }
      if (kind === 2) {
        return `<path d="M${f(x - 12)} ${f(y)}q4 -7 8 0t8 0t8 0" fill="none" ${strokeAttr(color, opacity)} stroke-width="3" stroke-linecap="round" transform="rotate(${angle} ${f(x)} ${f(y)})"/>`;
      }
      return `<path d="M${f(x)} ${f(y - 7)}L${f(x + 6.5)} ${f(y + 5)}L${f(x - 6.5)} ${f(y + 5)}Z" stroke-linejoin="round" ${fillAttr(color, opacity)} transform="rotate(${angle} ${f(x)} ${f(y)})"/>`;
    })
    .join("");
}

/** Loose rose petals drifting near the edges. */
export function petals(seed: number, area: Rect, avoid: Rect[], color: string): string {
  const random = seededRandom(seed + 23);
  const shape = petal(0, 16, 6.4, { belly: 0.5, point: 0.2 });
  return scatter(seed, 12, area, avoid, 70)
    .map(
      (point) =>
        `<path d="${shape}" ${fillAttr(color, 0.18 + random() * 0.22)} transform="translate(${xy(point)}) rotate(${Math.round(random() * 360)}) scale(${f(0.8 + random() * 0.6)})"/>`,
    )
    .join("");
}

/* ------------------------------------------------------------------ *
 * Rules and dividers
 * ------------------------------------------------------------------ */

export type DividerKind = "alpona" | "floral" | "stars" | "confetti" | "rose";

/** A short centred rule with a small motif in the middle, at baseline `y`. */
export function divider(
  kind: DividerKind,
  cx: number,
  y: number,
  width: number,
  color: string,
  accents: readonly string[] = [],
): string {
  const half = width / 2;
  const gap = kind === "confetti" ? 30 : 22;
  const rule =
    `<path d="M${f(cx - half)} ${f(y)}H${f(cx - gap)}M${f(cx + gap)} ${f(y)}H${f(cx + half)}" ${strokeAttr(color, 0.75)} stroke-width="1.1" stroke-linecap="round"/>` +
    `<g ${fillAttr(color)}>${dot([cx - half - 6, y], 1.6)}${dot([cx + half + 6, y], 1.6)}</g>`;
  let motif = "";
  if (kind === "alpona") {
    motif =
      `<g transform="translate(${f(cx)} ${f(y + 6)})" fill="none" ${strokeAttr(color)} stroke-width="1.1" stroke-linejoin="round">` +
      [-52, 0, 52].map((deg) => `<path d="${petal(2, deg === 0 ? 17 : 13, deg === 0 ? 4.2 : 3.4)}" transform="rotate(${deg})"/>`).join("") +
      `</g><g ${fillAttr(color)}>${dot([cx, y + 9], 1.8)}</g>`;
  } else if (kind === "floral") {
    motif =
      `<g ${fillAttr(color, 0.3)} ${strokeAttr(color)} stroke-width="1.1"><path d="${leaf([cx - 3, y], 285, 16, 3.4, 0.2)}${leaf([cx + 3, y], 75, 16, 3.4, -0.2)}"/></g>` +
      `<g ${fillAttr(color)}>${dot([cx, y], 2.6)}</g>`;
  } else if (kind === "stars") {
    motif = `<g ${fillAttr(color)}>${sparkle([cx, y], 11)}${dot([cx - 16, y], 1.4)}${dot([cx + 16, y], 1.4)}</g>`;
  } else if (kind === "confetti") {
    const palette = accents.length >= 3 ? accents : [color, color, color];
    motif = [-15, 0, 15].map((dx, i) => `<circle cx="${f(cx + dx)}" cy="${f(y)}" r="${i === 1 ? 4.2 : 3.2}" ${fillAttr(palette[i])}/>`).join("");
  } else {
    motif =
      `<path d="M${f(cx)} ${f(y - 7)}L${f(cx + 7)} ${f(y)}L${f(cx)} ${f(y + 7)}L${f(cx - 7)} ${f(y)}Z" fill="none" ${strokeAttr(color)} stroke-width="1.1"/>` +
      `<g ${fillAttr(color)}>${dot([cx, y], 2)}${dot([cx - 13, y], 1.3)}${dot([cx + 13, y], 1.3)}</g>`;
  }
  return rule + motif;
}

/** Fine double border with small diamonds where the inner rule turns. */
export function doubleBorder(width: number, height: number, inset: number, color: string): string {
  const inner = inset + 8;
  const diamond = (x: number, y: number) =>
    `<path d="M${f(x)} ${f(y - 4.5)}L${f(x + 4.5)} ${f(y)}L${f(x)} ${f(y + 4.5)}L${f(x - 4.5)} ${f(y)}Z"/>`;
  return (
    `<rect x="${inset}" y="${inset}" width="${width - inset * 2}" height="${height - inset * 2}" fill="none" ${strokeAttr(color, 0.7)} stroke-width="1.5"/>` +
    `<rect x="${inner}" y="${inner}" width="${width - inner * 2}" height="${height - inner * 2}" fill="none" ${strokeAttr(color, 0.45)} stroke-width="0.8"/>` +
    `<g ${fillAttr(color, 0.85)}>${diamond(inner, inner)}${diamond(width - inner, inner)}${diamond(inner, height - inner)}${diamond(width - inner, height - inner)}</g>`
  );
}

/* ------------------------------------------------------------------ *
 * Wax seal (brand card)
 * ------------------------------------------------------------------ */

/**
 * The house seal silhouette — the same construction as components/brand's
 * WaxSeal (low harmonics, three pooled bulges, seeded jitter, Catmull-Rom),
 * in a 100-unit box centred on the origin.
 */
const WAX_EDGE = (() => {
  const random = seededRandom(1971);
  const count = 44;
  const bulges = [34, 151, 248];
  const points: Point[] = range(count).map((i) => {
    const deg = (i * 360) / count;
    const t = (deg * Math.PI) / 180;
    const pooled = bulges.reduce((sum, at) => {
      const delta = ((deg - at + 540) % 360) - 180;
      return sum + 2.3 * Math.exp(-((delta / 11) ** 2));
    }, 0);
    const radius =
      44.6 + 1.1 * Math.sin(3 * t + 0.6) + 0.7 * Math.sin(5 * t + 2.1) + 0.35 * Math.sin(11 * t + 0.3) + pooled + (random() - 0.5) * 0.9;
    return polar(radius, deg);
  });
  let d = `M${xy(points[0])}`;
  for (let i = 0; i < count; i += 1) {
    const p0 = points[(i - 1 + count) % count];
    const p1 = points[i];
    const p2 = points[(i + 1) % count];
    const p3 = points[(i + 2) % count];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return `${d}Z`;
})();

/** Gradient definitions the seal needs; include once in `<defs>`. */
export function waxSealDefs(id: string): string {
  return (
    `<radialGradient id="${id}-body" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="#fff" stop-opacity="0.34"/><stop offset="0.38" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.7" stop-color="#000" stop-opacity="0.04"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></radialGradient>` +
    `<linearGradient id="${id}-rim" x1="0.15" y1="0.1" x2="0.85" y2="0.9"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></linearGradient>` +
    `<linearGradient id="${id}-well" x1="0.2" y1="0.1" x2="0.8" y2="0.9"><stop offset="0" stop-color="#000" stop-opacity="0.42"/><stop offset="0.5" stop-color="#000" stop-opacity="0.05"/><stop offset="1" stop-color="#fff" stop-opacity="0.55"/></linearGradient>` +
    `<radialGradient id="${id}-gloss"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<filter id="${id}-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>`
  );
}

/** A pressed wax seal of diameter `size` centred on `at` (glyph drawn separately). */
export function waxSeal(id: string, at: Point, size: number, wax: string, ink: string): string {
  const s = f(size / 100);
  const beads = range(40)
    .map((i) => dot(polar(30.4, (i * 360) / 40), 0.58))
    .join("");
  return (
    `<g transform="translate(${xy(at)}) scale(${s})">` +
    `<path d="${WAX_EDGE}" fill="#000" fill-opacity="0.35" transform="translate(0 3.5)" filter="url(#${id}-shadow)"/>` +
    `<path d="${WAX_EDGE}" ${fillAttr(wax)}/>` +
    `<path d="${WAX_EDGE}" fill="url(#${id}-body)"/>` +
    `<path d="${WAX_EDGE}" fill="none" stroke="url(#${id}-rim)" stroke-width="2.2"/>` +
    `<path d="${WAX_EDGE}" fill="none" stroke="#000" stroke-opacity="0.12" stroke-width="0.6" transform="scale(0.955)"/>` +
    `<circle r="34.5" fill="#000" fill-opacity="0.07"/>` +
    `<circle r="34.5" fill="none" stroke="url(#${id}-well)" stroke-width="2.6"/>` +
    `<circle r="27.6" fill="none" ${strokeAttr(ink, 0.38)} stroke-width="0.55"/>` +
    `<g ${fillAttr(ink, 0.5)}>${beads}</g>` +
    `<ellipse cx="-16" cy="-27" rx="12" ry="4.6" fill="url(#${id}-gloss)" transform="rotate(-32 -16 -27)"/>` +
    `</g>`
  );
}
