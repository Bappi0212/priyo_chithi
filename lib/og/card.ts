import "server-only";

import { BRAND } from "@/lib/constants";
import {
  BLESSINGS,
  formatEventWhen,
  getAgeLabel,
  getDisplayName,
  getDisplayNameEn,
  getMainEvent,
} from "@/lib/invitation";
import { cleanDomain } from "@/lib/site";
import { resolveTheme, type ThemeDefinition } from "@/lib/themes";
import type { InvitationType, PublicInvitation } from "@/lib/types";
import { fillAttr, mix, stop, strokeAttr } from "./color";
import type { CoverFrame } from "./image";
import {
  confetti,
  corners,
  divider,
  doubleBorder,
  petals,
  starField,
  waxSeal,
  waxSealDefs,
  type DividerKind,
  type Rect,
} from "./ornaments";
import {
  balanceTwoLines,
  fitLine,
  placeLine,
  scaleLine,
  type ShapedLine,
  type TextStyle,
} from "./text";

/**
 * Share-card composition (1200×630) as an SVG string.
 *
 * Every colour comes from the invitation's theme tokens (lib/themes) or the
 * brand constants; text is shaped into paths by ./text. A card with a cover
 * photo is composed in three layers: this SVG, the masked photo (./image),
 * then a thin overlay SVG with the gold frame drawn over the photo's edge.
 */

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

const W = CARD_WIDTH;
const H = CARD_HEIGHT;

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

interface Palette {
  /** Background gradient, top-left → bottom-right. */
  bg: [string, string];
  /** Soft light behind the text. */
  glow: string;
  glowOpacity: number;
  /** Edge darkening colour and strength (0 = none). */
  vignette: string;
  vignetteOpacity: number;
  ink: string;
  muted: string;
  eyebrow: string;
  latin: string;
  /** Name fill: gradient stops from top-left to bottom-right. */
  name: string[];
  /** Soft shadow under the name (null = none). */
  nameShadow: string | null;
  ornament: string;
  ornamentSoft: string;
  frame: string;
  /** Colour and strength of the soft shadow under the photo frame. */
  shadow: string;
  shadowOpacity: number;
}

/**
 * Wedding cards sit on the theme's primary colour (maroon / emerald with gold
 * foil) — the richest, most legible thumbnail. Dark themes use their night
 * base; the remaining light themes use their paper base.
 */
function paletteFor(theme: ThemeDefinition): Palette {
  const v = theme.vars;
  const foil = (light: string) => [
    mix(v["--inv-accent-soft"], light, 0.45),
    v["--inv-accent-soft"],
    v["--inv-accent"],
    mix(v["--inv-accent-soft"], light, 0.25),
  ];

  if (theme.type === "wedding" && theme.tone === "light") {
    return {
      bg: [v["--inv-primary"], v["--inv-primary-deep"]],
      glow: v["--inv-accent-soft"],
      glowOpacity: 0.16,
      vignette: v["--inv-primary-deep"],
      vignetteOpacity: 0.55,
      ink: v["--inv-on-primary"],
      muted: mix(v["--inv-on-primary"], v["--inv-primary"], 0.28),
      eyebrow: v["--inv-accent-soft"],
      latin: mix(v["--inv-on-primary"], v["--inv-accent-soft"], 0.35),
      name: foil(v["--inv-on-primary"]),
      nameShadow: v["--inv-primary-deep"],
      ornament: v["--inv-accent-soft"],
      ornamentSoft: v["--inv-accent"],
      frame: v["--inv-accent-soft"],
      shadow: v["--inv-primary-deep"],
      shadowOpacity: 0.7,
    };
  }
  if (theme.tone === "dark") {
    return {
      bg: [v["--inv-base-2"], v["--inv-base"]],
      glow: v["--inv-accent"],
      glowOpacity: 0.12,
      vignette: v["--inv-base"],
      vignetteOpacity: 0.5,
      ink: v["--inv-ink"],
      muted: v["--inv-muted"],
      eyebrow: v["--inv-accent"],
      latin: v["--inv-accent-soft"],
      name: foil(v["--inv-ink"]),
      nameShadow: v["--inv-base"],
      ornament: v["--inv-accent"],
      ornamentSoft: v["--inv-accent-soft"],
      frame: v["--inv-accent"],
      shadow: v["--inv-base"],
      shadowOpacity: 0.8,
    };
  }
  return {
    bg: [v["--inv-base"], v["--inv-base-2"]],
    glow: v["--inv-surface"],
    glowOpacity: 0.85,
    vignette: v["--inv-base-2"],
    vignetteOpacity: 0.6,
    ink: v["--inv-ink"],
    muted: v["--inv-muted"],
    eyebrow: v["--inv-primary-deep"],
    latin: v["--inv-muted"],
    name: [v["--inv-primary"], v["--inv-primary-deep"]],
    nameShadow: null,
    ornament: v["--inv-accent"],
    ornamentSoft: v["--inv-accent-soft"],
    frame: v["--inv-accent"],
    shadow: v["--inv-primary-deep"],
    shadowOpacity: 0.16,
  };
}

/* ------------------------------------------------------------------ *
 * Copy
 * ------------------------------------------------------------------ */

interface CardCopy {
  blessing: string;
  eyebrow: string;
  name: string;
  nameEn: string;
  detail: string;
  /** The detail line is a letter signature (set in the serif face). */
  signature: boolean;
  secondary: string;
}

/** Whether any Bengali name field is filled for the invitation's type. */
function hasBengaliName(invitation: PublicInvitation): boolean {
  const { content, type } = invitation;
  if (type === "wedding") return Boolean(content.wedding.groom.name_bn.trim() || content.wedding.bride.name_bn.trim());
  if (type === "birthday_invite") return Boolean(content.birthday.honoree_name_bn.trim());
  return Boolean(content.wish.recipient_name_bn.trim());
}

function cardCopy(invitation: PublicInvitation): CardCopy {
  const rawEn = getDisplayNameEn(invitation);
  // Without a Bengali name, the Latin name beats the admin-facing title.
  const name = (!hasBengaliName(invitation) && rawEn) || getDisplayName(invitation) || BRAND.name_bn;
  const nameEn = rawEn.toLowerCase() === name.toLowerCase() ? "" : rawEn;
  const main = getMainEvent(invitation);
  const when = main ? formatEventWhen(main) : "";
  const where = main ? main.venue.trim() : "";

  if (invitation.type === "wedding") {
    const tradition = invitation.content.wedding.tradition;
    const universal = tradition === "universal";
    return {
      blessing: universal ? "" : BLESSINGS[tradition].text,
      eyebrow: universal ? BLESSINGS.universal.text : "শুভ বিবাহ",
      name,
      nameEn,
      detail: when,
      signature: false,
      secondary: where,
    };
  }
  if (invitation.type === "birthday_invite") {
    return {
      blessing: "",
      eyebrow: getAgeLabel(invitation.content.birthday),
      name,
      nameEn,
      detail: when,
      signature: false,
      secondary: where,
    };
  }
  const sender = invitation.content.wish.sender_name.trim();
  return {
    blessing: "",
    eyebrow: "শুভ জন্মদিন",
    name,
    nameEn,
    detail: sender ? `ভালোবাসাসহ — ${sender}` : "",
    signature: true,
    secondary: invitation.content.wish.relation_line.trim(),
  };
}

/* ------------------------------------------------------------------ *
 * Cover frames
 * ------------------------------------------------------------------ */

export interface CoverPlacement extends CoverFrame {
  x: number;
  y: number;
}

/** Photo frame shape per invitation type: arch (wedding), circle (birthday), oval cameo (wish). */
export function getCoverPlacement(type: InvitationType): CoverPlacement {
  if (type === "birthday_invite") {
    const d = 440;
    const r = d / 2;
    return { x: 66, y: (H - d) / 2, width: d, height: d, maskPath: circlePath(r, r, r, r) };
  }
  if (type === "birthday_wish") {
    const width = 404;
    const height = 500;
    return {
      x: 84,
      y: (H - height) / 2,
      width,
      height,
      maskPath: circlePath(width / 2, height / 2, width / 2, height / 2),
    };
  }
  const width = 412;
  const height = 488;
  return { x: 70, y: (H - height) / 2, width, height, maskPath: archPath(0, 0, width, height) };
}

function archPath(x: number, y: number, width: number, height: number): string {
  const r = width / 2;
  return `M${x} ${y + height}V${y + r}A${r} ${r} 0 0 1 ${x + width} ${y + r}V${y + height}Z`;
}

function circlePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
}

/** The frame outline grown by `grow` px on every side, in card coordinates. */
function frameOutline(type: InvitationType, placement: CoverPlacement, grow: number): string {
  const { x, y, width, height } = placement;
  if (type === "wedding") return archPath(x - grow, y - grow, width + grow * 2, height + grow * 2);
  return circlePath(x + width / 2, y + height / 2, width / 2 + grow, height / 2 + grow);
}

/* ------------------------------------------------------------------ *
 * Vertical text stack
 * ------------------------------------------------------------------ */

type Block =
  | { kind: "line"; line: ShapedLine; fill: string; opacity?: number; gap: number; role: string }
  | { kind: "name"; lines: ShapedLine[]; gap: number; role: "name" }
  | { kind: "divider"; height: number; gap: number; role: "divider" };

const NAME_GAP_RATIO = 0.14;

function blockHeight(block: Block): number {
  if (block.kind === "line") return block.line.ascent + block.line.descent;
  if (block.kind === "divider") return block.height;
  return block.lines.reduce(
    (sum, line, i) => sum + line.ascent + line.descent + (i > 0 ? line.size * NAME_GAP_RATIO : 0),
    0,
  );
}

function stackHeight(blocks: Block[]): number {
  return blocks.reduce((sum, block, i) => sum + blockHeight(block) + (i > 0 ? block.gap : 0), 0);
}

/**
 * The name at the largest size that fits: one line when it reads well,
 * otherwise two balanced lines; truncated with an ellipsis only as a last resort.
 */
async function layoutName(text: string, style: TextStyle, maxWidth: number): Promise<ShapedLine[]> {
  const max = style.size;
  const single = await fitLine(text, style, maxWidth, 1);
  if (single.size >= max * 0.74) return [single];

  const pair = await balanceTwoLines(text, style);
  if (pair) {
    const widest = Math.max(pair[0].width, pair[1].width);
    const size = Math.min(max * 0.8, (maxWidth / widest) * max);
    if (size > single.size * 1.12) {
      const floor = max * 0.34;
      if (size >= floor) return pair.map((line) => scaleLine(line, Math.floor(size)));
      return Promise.all(pair.map((line) => fitLine(line.text, { ...style, size: floor }, maxWidth, floor)));
    }
  }
  return [await fitLine(text, style, maxWidth, max * 0.42)];
}

interface StackSpec {
  copy: CardCopy;
  palette: Palette;
  dividerKind: DividerKind;
  dividerAccents: readonly string[];
  maxWidth: number;
  scale: "column" | "wide";
}

async function buildStack({ copy, palette, maxWidth, scale }: StackSpec): Promise<Block[]> {
  const wide = scale === "wide";
  const blocks: Block[] = [];

  if (copy.blessing) {
    blocks.push({
      kind: "line",
      role: "blessing",
      line: await fitLine(copy.blessing, { family: "serif", size: wide ? 23 : 21, weight: 400 }, maxWidth, 16),
      fill: palette.muted,
      gap: 0,
    });
  }
  if (copy.eyebrow) {
    blocks.push({
      kind: "line",
      role: "eyebrow",
      line: await fitLine(copy.eyebrow, { family: "serif", size: wide ? 34 : 31, weight: 600 }, maxWidth, 22),
      fill: palette.eyebrow,
      gap: 16,
    });
  }
  blocks.push({
    kind: "name",
    role: "name",
    lines: await layoutName(copy.name, { family: "serif", size: wide ? 148 : 110, weight: 700 }, maxWidth),
    gap: 30,
  });
  if (copy.nameEn) {
    blocks.push({
      kind: "line",
      role: "latin",
      line: await fitLine(copy.nameEn, { family: "display", size: wide ? 46 : 41, weight: 500, italic: true }, maxWidth, 26),
      fill: palette.latin,
      gap: 18,
    });
  }
  if (copy.detail || copy.secondary) {
    blocks.push({ kind: "divider", role: "divider", height: 16, gap: 26 });
  }
  if (copy.detail) {
    blocks.push({
      kind: "line",
      role: "detail",
      line: await fitLine(
        copy.detail,
        copy.signature
          ? { family: "serif", size: wide ? 33 : 30, weight: 600 }
          : { family: "sans", size: wide ? 32 : 29, weight: 500 },
        maxWidth,
        21,
      ),
      fill: palette.ink,
      gap: 24,
    });
  }
  if (copy.secondary) {
    blocks.push({
      kind: "line",
      role: "secondary",
      line: await fitLine(copy.secondary, { family: "sans", size: wide ? 27 : 25, weight: 500 }, maxWidth, 20),
      fill: palette.muted,
      gap: 12,
    });
  }
  return blocks;
}

/** Drop the least important lines until the stack fits `available` px. */
function trimStack(blocks: Block[], available: number): Block[] {
  const order = ["secondary", "blessing", "latin"];
  let result = blocks;
  for (const role of order) {
    if (stackHeight(result) <= available) break;
    result = result.filter((block) => block.role !== role);
  }
  return result;
}

interface Rendered {
  svg: string;
  defs: string;
  bounds: Rect;
}

function renderStack(
  blocks: Block[],
  cx: number,
  top: number,
  bottom: number,
  spec: StackSpec,
): Rendered {
  const { palette } = spec;
  const total = stackHeight(blocks);
  let cursor = top + Math.max(0, (bottom - top - total) / 2);
  const startY = cursor;
  let widest = 0;
  const parts: string[] = [];
  const defs: string[] = [];

  blocks.forEach((block, index) => {
    if (index > 0) cursor += block.gap;

    if (block.kind === "divider") {
      parts.push(divider(spec.dividerKind, cx, cursor + block.height / 2, 200, palette.ornament, spec.dividerAccents));
      cursor += block.height;
      return;
    }

    if (block.kind === "line") {
      const baseline = cursor + block.line.ascent;
      parts.push(placeLine(block.line, cx, baseline, { fill: block.fill, anchor: "middle", opacity: block.opacity }));
      widest = Math.max(widest, block.line.width);
      cursor = baseline + block.line.descent;
      return;
    }

    // Name: glyphs become a mask over a foil/gradient rectangle.
    const glyphs: string[] = [];
    const nameTop = cursor;
    block.lines.forEach((line, i) => {
      if (i > 0) cursor += line.size * NAME_GAP_RATIO;
      const baseline = cursor + line.ascent;
      glyphs.push(placeLine(line, cx, baseline, { fill: "#fff", anchor: "middle" }));
      widest = Math.max(widest, line.width);
      cursor = baseline + line.descent;
    });
    const nameWidth = Math.max(...block.lines.map((line) => line.width));
    const box = { x: cx - nameWidth / 2 - 8, y: nameTop - 8, width: nameWidth + 16, height: cursor - nameTop + 16 };
    const stops = palette.name.map((color, i) => stop(i / Math.max(1, palette.name.length - 1), color)).join("");
    defs.push(
      `<linearGradient id="name-fill" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>`,
      `<mask id="name-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">${glyphs.join("")}</mask>`,
    );
    if (palette.nameShadow) {
      const shadow = glyphs.join("").replaceAll('fill="#fff"', `${fillAttr(palette.nameShadow, 0.55)}`);
      parts.push(`<g transform="translate(0 3)" filter="url(#soft-blur)">${shadow}</g>`);
    }
    parts.push(
      `<rect x="${box.x.toFixed(1)}" y="${box.y.toFixed(1)}" width="${box.width.toFixed(1)}" height="${box.height.toFixed(1)}" fill="url(#name-fill)" mask="url(#name-mask)"/>`,
    );
  });

  return {
    svg: parts.join(""),
    defs: defs.join(""),
    bounds: { x: cx - widest / 2, y: startY, width: widest, height: cursor - startY },
  };
}

/* ------------------------------------------------------------------ *
 * Shared layers
 * ------------------------------------------------------------------ */

function backgroundDefs(palette: Palette, glowAt: [number, number]): string {
  return (
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stop(0, palette.bg[0])}${stop(1, palette.bg[1])}</linearGradient>` +
    `<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${glowAt[0]}" cy="${glowAt[1]}" r="520">${stop(0, palette.glow, palette.glowOpacity)}${stop(0.55, palette.glow, palette.glowOpacity * 0.35)}${stop(1, palette.glow, 0)}</radialGradient>` +
    `<radialGradient id="vignette" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${H / 2}" r="760">${stop(0.45, palette.vignette, 0)}${stop(1, palette.vignette, palette.vignetteOpacity)}</radialGradient>` +
    `<filter id="soft-blur" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>` +
    `<filter id="frame-shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>`
  );
}

function backgroundLayer(): string {
  return `<rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#vignette)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>`;
}

async function footer(domain: string, cx: number, baseline: number, palette: Palette): Promise<string> {
  const host = cleanDomain(domain) || BRAND.domain;
  const line = await fitLine(`${BRAND.name_bn} · ${host}`, { family: "serif", size: 22, weight: 600 }, 520, 16);
  return placeLine(line, cx, baseline, { fill: palette.muted, anchor: "middle", opacity: 0.92 });
}

function dividerKindFor(theme: ThemeDefinition): DividerKind {
  return theme.ornament;
}

/** Theme ornament layer, kept clear of the text and photo. */
function ornamentLayer(theme: ThemeDefinition, palette: Palette, avoid: Rect[], withCover: boolean, seed: number): string {
  const box: Rect = { x: 34, y: 34, width: W - 68, height: H - 68 };
  const area: Rect = { x: 44, y: 44, width: W - 88, height: H - 88 };
  const only = withCover ? (["tr", "br"] as const) : undefined;

  switch (theme.ornament) {
    case "alpona":
      return corners("alpona", box, { scale: withCover ? 0.82 : 1, color: palette.ornament, soft: palette.ornamentSoft, opacity: 0.9, only });
    case "floral":
      return corners("floral", box, { scale: withCover ? 0.9 : 1.05, color: palette.ornament, soft: palette.ornamentSoft, opacity: 0.9, only });
    case "rose":
      return (
        petals(seed, area, avoid, theme.vars["--inv-primary"]) +
        corners("rose", box, { scale: withCover ? 0.85 : 1, color: theme.vars["--inv-primary"], soft: palette.ornamentSoft, opacity: 0.7, only })
      );
    case "stars":
      return starField(seed, area, avoid, palette.ornament, palette.ornamentSoft);
    case "confetti":
      return confetti(seed, area, avoid, theme.confetti);
  }
}

function seedOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pad(rect: Rect, by: number): Rect {
  return { x: rect.x - by, y: rect.y - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}

function svgDocument(defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
}

/* ------------------------------------------------------------------ *
 * Invitation card
 * ------------------------------------------------------------------ */

export interface InvitationCardLayers {
  /** Full card (background, ornament, text, frame shadow). */
  base: string;
  /** Frame drawn over the photo's edge; `null` for the typographic layout. */
  overlay: string | null;
}

/**
 * Compose the card. With `cover` the photo sits in a frame on the left
 * (see {@link getCoverPlacement}) and the text is centred in the right
 * column; without it the composition is centred on the whole card.
 */
export async function composeInvitationCard(
  invitation: PublicInvitation,
  domain: string,
  cover: CoverPlacement | null,
): Promise<InvitationCardLayers> {
  const theme = resolveTheme(invitation.theme, invitation.type);
  const palette = paletteFor(theme);
  const copy = cardCopy(invitation);
  const seed = seedOf(invitation.slug);

  const column = cover
    ? { left: cover.x + cover.width + 44, right: W - 64 }
    : { left: 120, right: W - 120 };
  const cx = (column.left + column.right) / 2;
  const spec: StackSpec = {
    copy,
    palette,
    dividerKind: dividerKindFor(theme),
    dividerAccents: theme.confetti.slice(0, 3),
    maxWidth: column.right - column.left,
    scale: cover ? "column" : "wide",
  };

  const footerBaseline = H - 54;
  const top = 64;
  const bottom = footerBaseline - 52;
  const blocks = trimStack(await buildStack(spec), bottom - top);
  const text = renderStack(blocks, cx, top, bottom, spec);

  const avoid: Rect[] = [pad(text.bounds, 36), { x: cx - 230, y: footerBaseline - 34, width: 460, height: 50 }];
  let frameBack = "";
  let overlay: string | null = null;

  if (cover) {
    avoid.push(pad({ x: cover.x, y: cover.y, width: cover.width, height: cover.height }, 30));
    frameBack =
      `<path d="${frameOutline(invitation.type, cover, 0)}" ${fillAttr(palette.shadow, palette.shadowOpacity)} transform="translate(0 12)" filter="url(#frame-shadow)"/>` +
      `<path d="${frameOutline(invitation.type, cover, 0)}" ${fillAttr(palette.bg[1])}/>`;
    overlay = svgDocument(
      "",
      `<path d="${frameOutline(invitation.type, cover, 0)}" fill="none" ${strokeAttr(palette.frame)} stroke-width="3"/>` +
        `<path d="${frameOutline(invitation.type, cover, 11)}" fill="none" ${strokeAttr(palette.frame, 0.7)} stroke-width="1.2"/>` +
        frameFinial(invitation.type, cover, palette.frame),
    );
  }

  const glowAt: [number, number] = [cx, text.bounds.y + text.bounds.height / 2];
  const defs = backgroundDefs(palette, glowAt) + text.defs;
  const body =
    backgroundLayer() +
    doubleBorder(W, H, 18, palette.ornament) +
    ornamentLayer(theme, palette, avoid, cover !== null, seed) +
    frameBack +
    text.svg +
    (await footer(domain, cx, footerBaseline, palette));

  return { base: svgDocument(defs, body), overlay };
}

/** A small jewel at the crown of the frame. */
function frameFinial(type: InvitationType, cover: CoverPlacement, color: string): string {
  const cx = cover.x + cover.width / 2;
  const y = cover.y - 11;
  if (type === "wedding") {
    return (
      `<path d="M${cx} ${y - 17}L${cx + 5.5} ${y - 8.5}L${cx} ${y}L${cx - 5.5} ${y - 8.5}Z" ${fillAttr(color)}/>`
    );
  }
  return `<circle cx="${cx}" cy="${y}" r="5" ${fillAttr(color)}/><circle cx="${cx}" cy="${y}" r="9" fill="none" ${strokeAttr(color, 0.7)} stroke-width="1"/>`;
}

/* ------------------------------------------------------------------ *
 * Brand card
 * ------------------------------------------------------------------ */

/** The default share image: the house seal, the name, the tagline. */
export async function composeBrandCard(domain: string = BRAND.domain): Promise<string> {
  const c = BRAND.colors;
  const palette: Palette = {
    bg: [c.maroon, c.burgundy],
    glow: c.champagne,
    glowOpacity: 0.15,
    vignette: c.burgundy,
    vignetteOpacity: 0.6,
    ink: c.ivory,
    muted: mix(c.ivory, c.maroon, 0.28),
    eyebrow: c.champagne,
    latin: mix(c.ivory, c.champagne, 0.35),
    name: [mix(c.champagne, c.ivory, 0.45), c.champagne, c.gold, mix(c.champagne, c.ivory, 0.25)],
    nameShadow: c.burgundy,
    ornament: c.champagne,
    ornamentSoft: c.gold,
    frame: c.champagne,
    shadow: c.burgundy,
    shadowOpacity: 0.7,
  };
  const cx = W / 2;
  const seal = { at: [cx, 128] as [number, number], size: 124 };

  const copy: CardCopy = {
    blessing: "",
    eyebrow: "",
    name: BRAND.name_bn,
    nameEn: BRAND.name_en,
    detail: "",
    signature: false,
    secondary: "",
  };
  const spec: StackSpec = {
    copy,
    palette,
    dividerKind: "alpona",
    dividerAccents: [],
    maxWidth: 900,
    scale: "wide",
  };
  const blocks: Block[] = [
    { kind: "name", role: "name", lines: [await fitLine(BRAND.name_bn, { family: "serif", size: 132, weight: 700 }, 900)], gap: 0 },
    {
      kind: "line",
      role: "latin",
      line: await fitLine(BRAND.name_en, { family: "display", size: 46, weight: 500, italic: true }, 900),
      fill: palette.latin,
      gap: 18,
    },
    { kind: "divider", role: "divider", height: 16, gap: 28 },
  ];
  blocks.push({
    kind: "line",
    role: "tagline",
    line: await fitLine(BRAND.tagline_bn, { family: "sans", size: 28, weight: 500 }, 900, 20),
    fill: palette.ink,
    opacity: 0.92,
    gap: 26,
  });

  const text = renderStack(blocks, cx, 206, H - 96, spec);
  const host = cleanDomain(domain) || BRAND.domain;
  const domainLine = await fitLine(host, { family: "display", size: 24, weight: 600, tracking: 0.14 }, 600);
  const blossom = BLOSSOM_PATH;

  const defs = backgroundDefs(palette, [cx, 300]) + text.defs + waxSealDefs("seal");
  const body =
    backgroundLayer() +
    doubleBorder(W, H, 18, palette.ornament) +
    corners("alpona", { x: 34, y: 34, width: W - 68, height: H - 68 }, { scale: 1.05, color: palette.ornament, soft: palette.ornamentSoft, opacity: 0.9 }) +
    waxSeal("seal", seal.at, seal.size, c.gold, c.maroon) +
    `<path d="${blossom}" ${fillAttr(c.maroon, 0.9)} transform="translate(${seal.at[0]} ${seal.at[1]}) scale(5.2) translate(-24 -28.5)"/>` +
    text.svg +
    placeLine(domainLine, cx, H - 52, { fill: palette.ornament, anchor: "middle", opacity: 0.9 });

  return svgDocument(defs, body);
}

/** The four-petal alpona blossom pressed into the brand seal (components/brand/logo, 48-unit grid). */
const BLOSSOM_PATH =
  "M24 24.1c.9 1.1 1 2.3 0 3.3-1-1-.9-2.2 0-3.3ZM24 32.9c-.9-1.1-1-2.3 0-3.3 1 1 .9 2.2 0 3.3ZM19.6 28.5c1.1-.9 2.3-1 3.3 0-1 1-2.2.9-3.3 0ZM28.4 28.5c-1.1.9-2.3 1-3.3 0 1-1 2.2-.9 3.3 0Z";
