/**
 * Drafting toolkit for the ornament library.
 *
 * Every ornament is constructed, not traced: petals are rotated copies of one
 * outline, tendrils are tangent-continuous sweeps that end in true volutes,
 * dotted rings are evenly divided paths. The helpers below are pure and run
 * once at module load to precompute compact path data.
 *
 * Angles use compass convention throughout: 0° points north (up) and angles
 * grow clockwise, so 90° is east, 180° south, 270° west.
 */

export type Point = readonly [number, number];

/** Shortest decimal string with at most two fraction digits. */
export function f(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? "0" : String(rounded);
}

/** `x y` coordinate pair for path data. */
export function xy(point: Point): string {
  return `${f(point[0])} ${f(point[1])}`;
}

/** Unit vector for a compass heading. */
export function unit(deg: number): Point {
  const rad = (deg * Math.PI) / 180;
  return [Math.sin(rad), -Math.cos(rad)];
}

/** Point at `radius` from `origin` along compass heading `deg`. */
export function polar(radius: number, deg: number, origin: Point = [0, 0]): Point {
  const [ux, uy] = unit(deg);
  return [origin[0] + radius * ux, origin[1] + radius * uy];
}

/** `[0, 1, …, count - 1]`. */
export function range(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

/** Mirror a point across the vertical axis through the origin. */
export function mirrorX(point: Point): Point {
  return [-point[0], point[1]];
}

/** Rotate a point around the origin by a compass angle. */
export function rotate(point: Point, deg: number): Point {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [point[0] * cos - point[1] * sin, point[0] * sin + point[1] * cos];
}

/** Point on a cubic Bézier at parameter `t`. */
export function cubicAt(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  t: number,
): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ];
}

export type Cubic = readonly [Point, Point, Point, Point];

/** Split a cubic at `t` (de Casteljau) into the parts before and after it. */
export function splitCubic(curve: Cubic, t: number): [Cubic, Cubic] {
  const lerp = (a: Point, b: Point): Point => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  const [p0, p1, p2, p3] = curve;
  const a = lerp(p0, p1);
  const b = lerp(p1, p2);
  const c = lerp(p2, p3);
  const ab = lerp(a, b);
  const bc = lerp(b, c);
  const mid = lerp(ab, bc);
  return [
    [p0, a, ab, mid],
    [mid, bc, c, p3],
  ];
}

/** Apply a point transform to all four control points of a cubic. */
export function mapCubic(curve: Cubic, map: (point: Point) => Point): Cubic {
  return [map(curve[0]), map(curve[1]), map(curve[2]), map(curve[3])];
}

/** The same curve traversed from its end to its start. */
export function reverseCubic(curve: Cubic): Cubic {
  return [curve[3], curve[2], curve[1], curve[0]];
}

/** `C…` command for a cubic whose start point is already the current point. */
export function cubicTo(curve: Cubic): string {
  return `C${xy(curve[1])} ${xy(curve[2])} ${xy(curve[3])}`;
}

/**
 * Parameter on `a` where it first crosses `b`, walking `a` from parameter
 * `from` towards `to` (the default walks back from the tip, which finds where
 * a line emerges from behind another shape). Returns `to` when the curves do
 * not cross.
 */
export function crossing(a: Cubic, b: Cubic, from = 0.98, to = 0.02): number {
  const STEPS_A = 360;
  const STEPS_B = 120;
  const other = range(STEPS_B + 1).map((i) => cubicAt(...b, i / STEPS_B));
  let previous = cubicAt(...a, from);
  for (let i = 1; i <= STEPS_A; i += 1) {
    const t = from + ((to - from) * i) / STEPS_A;
    const current = cubicAt(...a, t);
    const rx = current[0] - previous[0];
    const ry = current[1] - previous[1];
    for (let j = 0; j < STEPS_B; j += 1) {
      const q = other[j];
      const sx = other[j + 1][0] - q[0];
      const sy = other[j + 1][1] - q[1];
      const denominator = rx * sy - ry * sx;
      if (denominator === 0) continue;
      const qx = q[0] - previous[0];
      const qy = q[1] - previous[1];
      const alongA = (qx * sy - qy * sx) / denominator;
      const alongB = (qx * ry - qy * rx) / denominator;
      if (alongA >= 0 && alongA <= 1 && alongB >= 0 && alongB <= 1) {
        return t - ((to - from) / STEPS_A) * (1 - alongA);
      }
    }
    previous = current;
  }
  return to;
}

/* ------------------------------------------------------------------ *
 * Petals and leaves
 * ------------------------------------------------------------------ */

export interface PetalOptions {
  /** How far along its length the petal is widest (0–1). */
  belly?: number;
  /** 0 = rounded tip, 1 = needle-sharp ogee tip. */
  point?: number;
}

/**
 * Control points of the right-hand edge of a lotus petal that grows north
 * from radius `from` to its tip at radius `to`, about `width` wide at the
 * belly on each side of the axis. The left edge is its mirror image.
 */
export function petalEdge(
  from: number,
  to: number,
  width: number,
  { belly = 0.34, point = 0.55 }: PetalOptions = {},
): Cubic {
  const length = to - from;
  return [
    [0, -from],
    [width * 1.56, -(from + length * belly * 0.6)],
    [width * (0.94 - point * 0.56), -(from + length * (0.64 + point * 0.18))],
    [0, -to],
  ];
}

/** Closed outline of the petal described by {@link petalEdge}. */
export function petal(
  from: number,
  to: number,
  width: number,
  options?: PetalOptions,
): string {
  const [p0, p1, p2, p3] = petalEdge(from, to, width, options);
  return `M${xy(p0)}C${xy(p1)} ${xy(p2)} ${xy(p3)}C${xy(mirrorX(p2))} ${xy(mirrorX(p1))} ${xy(p0)}Z`;
}

/**
 * The visible tip of a petal that sits behind its neighbours: both edges of
 * the petal described by `edge`, drawn only from edge parameter `t` up to the
 * tip. Pair it with {@link crossing} so the lines stop exactly on the petal in
 * front.
 */
export function petalTip(edge: Cubic, t: number): string {
  const [, upper] = splitCubic(edge, t);
  const down = reverseCubic(mapCubic(upper, mirrorX));
  return `M${xy(upper[0])}${cubicTo(upper)}${cubicTo(down)}`;
}

/**
 * Almond leaf: from `base` along compass heading `deg`, `length` long and
 * `width` wide on each side. `lean` (-1…1) shifts the belly sideways for a
 * leaf that curves with the stem.
 */
export function leaf(
  base: Point,
  deg: number,
  length: number,
  width: number,
  lean = 0,
): string {
  const [ux, uy] = unit(deg);
  const [nx, ny] = unit(deg + 90);
  const tip: Point = [base[0] + ux * length, base[1] + uy * length];
  const mid = (along: number, side: number): Point => [
    base[0] + ux * length * along + nx * width * side,
    base[1] + uy * length * along + ny * width * side,
  ];
  const right = mid(0.42, 1.9 + lean);
  const left = mid(0.42, -1.9 + lean);
  return `M${xy(base)}Q${xy(right)} ${xy(tip)}Q${xy(left)} ${xy(base)}Z`;
}

/* ------------------------------------------------------------------ *
 * Sweeps and volutes
 * ------------------------------------------------------------------ */

/**
 * Cubic segment (`C…`) from `a` to `b` that leaves along compass heading
 * `ha` and arrives along `hb`. Chaining sweeps with matching headings gives
 * a tangent-continuous line.
 */
export function sweep(
  a: Point,
  ha: number,
  b: Point,
  hb: number,
  tension = 0.36,
): string {
  const reach = Math.hypot(b[0] - a[0], b[1] - a[1]) * tension;
  const [ax, ay] = unit(ha);
  const [bx, by] = unit(hb);
  const c1: Point = [a[0] + ax * reach, a[1] + ay * reach];
  const c2: Point = [b[0] - bx * reach, b[1] - by * reach];
  return `C${xy(c1)} ${xy(c2)} ${xy(b)}`;
}

/**
 * Volute (scroll) appended to a line that has reached `start` travelling
 * along `heading`: quarter arcs whose radius shrinks by `decay` each quarter
 * turn, each tangent to the last. Returns arc commands only.
 */
export function volute(
  start: Point,
  heading: number,
  radius: number,
  quarters: number,
  clockwise = true,
  decay = 0.72,
): string {
  let d = "";
  let [px, py] = start;
  let h = heading;
  let r = radius;
  const turn = clockwise ? 90 : -90;
  for (let i = 0; i < quarters; i += 1) {
    const [nx, ny] = unit(h + turn);
    const cx = px + nx * r;
    const cy = py + ny * r;
    const [ux, uy] = unit(h);
    px = cx + ux * r;
    py = cy + uy * r;
    d += `A${f(r)} ${f(r)} 0 0 ${clockwise ? 1 : 0} ${f(px)} ${f(py)}`;
    h += turn;
    r *= decay;
  }
  return d;
}

/* ------------------------------------------------------------------ *
 * Rings
 * ------------------------------------------------------------------ */

/** Full circle as a path starting at north (so dashes and dots align with petals). */
export function ring(radius: number): string {
  const r = f(radius);
  return `M0 ${f(-radius)}a${r} ${r} 0 1 1 0 ${f(radius * 2)}a${r} ${r} 0 1 1 0 ${f(-radius * 2)}`;
}

/** Circular arc of `radius` around `origin` from compass angle `from` to `to` (clockwise). */
export function arc(
  radius: number,
  from: number,
  to: number,
  origin: Point = [0, 0],
): string {
  const start = polar(radius, from, origin);
  const end = polar(radius, to, origin);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${xy(start)}A${f(radius)} ${f(radius)} 0 ${large} 1 ${xy(end)}`;
}

/**
 * Ring of `count` scallops standing on a circle of `radius`, each bulging
 * outward by `rise`. One closed path; `offset` rotates the whole ring.
 */
export function scallops(
  radius: number,
  count: number,
  rise: number,
  from = 0,
  to = 360,
): string {
  const step = (to - from) / count;
  const chord = 2 * radius * Math.sin((step * Math.PI) / 360);
  // Radius of an arc with the given chord and sagitta.
  const sagitta = rise + radius * (1 - Math.cos((step * Math.PI) / 360));
  const r = f(chord ** 2 / (8 * sagitta) + sagitta / 2);
  let d = `M${xy(polar(radius, from))}`;
  for (let i = 1; i <= count; i += 1) {
    d += `A${r} ${r} 0 0 1 ${xy(polar(radius, from + step * i))}`;
  }
  return d;
}

/**
 * Props for a `<path>` that renders `count` evenly spaced round dots along
 * the open path `d`, the first and last sitting on its ends. The dot diameter
 * is the stroke width, so these paths must stay outside hairline groups.
 */
export function dotted(d: string, count: number, diameter: number) {
  return {
    d,
    // A hair longer than the last dot so rounding can never drop it.
    pathLength: count - 0.998,
    strokeDasharray: "0.001 0.999",
    strokeLinecap: "round" as const,
    strokeWidth: diameter,
    fill: "none",
  };
}

/**
 * Props for a `<path>` that renders a full ring of `count` evenly spaced
 * round dots, the first one at north. The path stops half a step short of
 * closing so the first dot is never doubled.
 */
export function dotRing(radius: number, count: number, diameter: number) {
  const sweepDeg = (360 * (count - 0.5)) / count;
  const r = f(radius);
  const half = polar(radius, 180);
  const end = polar(radius, sweepDeg);
  return {
    d: `M0 ${f(-radius)}A${r} ${r} 0 0 1 ${xy(half)}A${r} ${r} 0 0 1 ${xy(end)}`,
    pathLength: count - 0.5,
    strokeDasharray: "0.001 0.999",
    strokeLinecap: "round" as const,
    strokeWidth: diameter,
    fill: "none",
  };
}

/* ------------------------------------------------------------------ *
 * Shared SVG attributes
 * ------------------------------------------------------------------ */

/** Ornaments are decorative: hidden from assistive tech and from tab order. */
export const DECORATIVE = {
  "aria-hidden": true,
  focusable: "false",
} as const;

/**
 * Class for a group whose strokes are hairlines: they keep their CSS-pixel
 * weight however large the ornament is drawn, so every ornament on a page
 * shares one line weight.
 */
export const HAIRLINE = "**:[vector-effect:non-scaling-stroke]";

/** Encode an SVG document as a CSS `url()` for mask / background images. */
export function svgUrl(svg: string): string {
  const encoded = svg
    .replace(/"/g, "'")
    .replace(/%/g, "%25")
    .replace(/#/g, "%23")
    .replace(/</g, "%3C")
    .replace(/>/g, "%3E")
    .replace(/\s+/g, " ");
  return `url("data:image/svg+xml,${encoded}")`;
}
