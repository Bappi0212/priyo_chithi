import type { NextConfig } from "next";

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

/**
 * Remote image sources. Supabase Storage public objects are the only remote
 * origin the app ever renders through `next/image`: uploads come back as
 * https://<project-ref>.supabase.co/storage/v1/object/public/invitations/…
 * (`**.supabase.co` matches any subdomain, never the bare or a look-alike
 * domain). Public object URLs carry no port or query string, so both are
 * pinned to "none".
 */
const remotePatterns: RemotePattern[] = [
  {
    protocol: "https",
    hostname: "**.supabase.co",
    port: "",
    pathname: "/storage/v1/object/public/**",
    search: "",
  },
];

// Self-hosted / custom-domain Supabase projects: allow exactly the configured
// host. (A self-hosted instance on a private/LAN IP would also need
// `images.dangerouslyAllowLocalIP`, which is deliberately not set.)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
if (supabaseUrl) {
  try {
    const parsed = new URL(supabaseUrl);
    if (!parsed.hostname.endsWith(".supabase.co")) {
      remotePatterns.push({
        protocol: parsed.protocol === "http:" ? "http" : "https",
        hostname: parsed.hostname,
        port: parsed.port,
        pathname: "/storage/v1/object/public/**",
        search: "",
      });
    }
  } catch {
    // An invalid URL is reported by the storage layer at runtime; keep the build going.
  }
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // SAMEORIGIN (not DENY): the admin studio embeds /admin/preview in an iframe.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

/**
 * Development only: allow phones and tablets on the same Wi-Fi to open the dev
 * server through the machine's LAN address (e.g. http://192.168.0.103:3000),
 * which is how the invitation pages are best tested. Private ranges only.
 */
const lanDevOrigins = [
  "192.168.*.*",
  "10.*.*.*",
  ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`),
  "*.local",
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  allowedDevOrigins: lanDevOrigins,
  images: {
    // Only these local folders may go through the image optimizer.
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/demo/**", search: "" },
      { pathname: "/brand/**", search: "" },
      // Pictures of the hand-made personal pages (public/invitations/<slug>/).
      { pathname: "/invitations/**", search: "" },
    ],
    remotePatterns,
    // Uploaded files get unique, immutable names — keep optimized variants for 30 days.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // The share-card renderer shapes Bengali text with HarfBuzz (WASM). Keep the
  // package external so it can locate its .wasm file next to its own module…
  serverExternalPackages: ["harfbuzzjs"],
  // …and make sure the fonts and the WASM binary ship with the /og function.
  outputFileTracingIncludes: {
    "/og/**": [
      "./assets/fonts/**/*",
      "./node_modules/harfbuzzjs/dist/*.wasm",
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/uploads/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
