import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/constants";
import { getPublicInvitationView } from "@/lib/data/public";
import type { PublicInvitationView } from "@/lib/data/public";
import {
  DEFAULT_OG_IMAGE_PATH,
  getOgImagePath,
  renderBrandCard,
  renderInvitationCard,
} from "@/lib/og";

/**
 * GET /og/{slug}/{version}.jpg — the invitation's share card.
 *
 * The version segment (see `getOgImagePath`) only makes each saved revision
 * a new URL for crawlers; the rendered bytes are cached per slug and dropped
 * whenever the invitation's cache tag is revalidated on save.
 */

type CardMode = "invitation" | "brand";

const IMMUTABLE = "public, max-age=31536000, immutable";
/** Fallbacks and misses must not be pinned in crawler / CDN caches for a year. */
const SHORT = "public, max-age=300";
const VERSION_PATTERN = /^[a-z0-9-]{1,40}$/i;
const YEAR_SECONDS = 31536000;

/**
 * Only the URL the page currently advertises is cached for long, and never
 * beyond the moment the link expires: a stale or invented version, and the
 * brand card of a paused / expired link, are cached briefly so a later
 * change of state is not pinned in crawler and CDN caches.
 */
function cacheControlFor(view: PublicInvitationView, version: string, mode: CardMode): string {
  if (mode !== "invitation") return SHORT;
  const current = getOgImagePath(view.invitation).split("/").pop();
  if (version !== current) return SHORT;
  if (!view.invitation.expires_at) return IMMUTABLE;
  const secondsLeft = Math.floor((Date.parse(view.invitation.expires_at) - Date.now()) / 1000);
  if (!Number.isFinite(secondsLeft) || secondsLeft <= 300) return SHORT;
  return `public, max-age=${Math.min(YEAR_SECONDS, secondsLeft)}`;
}

async function getCardBase64(slug: string, mode: CardMode): Promise<string | null> {
  "use cache";
  cacheTag(CACHE_TAGS.invitation(slug));
  cacheLife("max");

  const view = await getPublicInvitationView(slug);
  if (!view) return null;
  const bytes =
    mode === "invitation" ? await renderInvitationCard(view) : await renderBrandCard(view.brand.domain);
  return Buffer.from(bytes).toString("base64");
}

function jpeg(bytes: Uint8Array, cacheControl: string): Response {
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": cacheControl,
    },
  });
}

function notFound(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": SHORT },
  });
}

async function fallback(): Promise<Response> {
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", DEFAULT_OG_IMAGE_PATH));
    return jpeg(bytes, SHORT);
  } catch (error) {
    console.error("[og] default share image is missing:", error);
    return notFound();
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; version: string }> },
): Promise<Response> {
  const { slug, version } = await params;
  if (!VERSION_PATTERN.test(version.replace(/\.jpg$/i, ""))) return notFound();

  try {
    const view = await getPublicInvitationView(slug);
    if (!view) return notFound();

    const mode: CardMode = view.availability === "live" ? "invitation" : "brand";
    const base64 = await getCardBase64(slug, mode);
    if (!base64) return notFound();
    return jpeg(Buffer.from(base64, "base64"), cacheControlFor(view, version, mode));
  } catch (error) {
    console.error(`[og] rendering the share card for "${slug}" failed:`, error);
    return fallback();
  }
}
