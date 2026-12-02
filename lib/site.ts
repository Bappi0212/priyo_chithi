import { BRAND } from "./constants";

/**
 * Canonical origin of the deployment, without a trailing slash.
 *
 * Resolution order:
 * 1. `NEXT_PUBLIC_SITE_URL` (set this in production: `https://priyochithi.com`)
 * 2. Vercel's production / deployment URL
 * 3. `http://localhost:3000`
 *
 * Safe on both server and client: `NEXT_PUBLIC_SITE_URL` is inlined at build
 * time and the Vercel variables are only present on the server.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return stripTrailingSlash(withProtocol(explicit));

  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction) return `https://${stripTrailingSlash(vercelProduction)}`;

  const vercelDeployment = process.env.VERCEL_URL?.trim();
  if (vercelDeployment) return `https://${stripTrailingSlash(vercelDeployment)}`;

  return "http://localhost:3000";
}

/** Absolute URL for a site-relative path. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * The origin to show in links the admin copies for clients.
 *
 * In the browser on a real deployment this is `https://{settings.domain}`; on
 * localhost / LAN previews it stays the current origin so copied links work.
 */
export function getShareOrigin(domain: string | null | undefined): string {
  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    const isLocal =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]" ||
      hostname.endsWith(".local") ||
      /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(hostname);
    if (isLocal) return origin;
    // Preview deployments keep their own origin; only the configured domain is rewritten.
    const clean = cleanDomain(domain);
    if (clean && (hostname === clean || hostname === `www.${clean}`)) {
      return `https://${clean}`;
    }
    return origin;
  }
  const clean = cleanDomain(domain);
  return clean ? `https://${clean}` : getSiteUrl();
}

/** `https://www.PriyoChithi.com/` → `priyochithi.com`. */
export function cleanDomain(domain: string | null | undefined): string {
  if (!domain) return "";
  return domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
}

/** `priyochithi.com/rony-sadia` — the short form shown in the UI. */
export function displayLink(
  domain: string | null | undefined,
  slug: string,
): string {
  return `${cleanDomain(domain) || BRAND.domain}/${slug}`;
}

function withProtocol(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}
