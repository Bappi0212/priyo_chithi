import type { PackageId, SiteSettings } from "./types";

/* ------------------------------------------------------------------ *
 * Brand
 * ------------------------------------------------------------------ */

export const BRAND = {
  name_bn: "প্রিয় চিঠি",
  name_en: "Priyo Chithi",
  domain: "priyochithi.com",
  tagline_bn:
    "বিয়ে, জন্মদিন ও প্রিয়জনের বিশেষ দিনের আধুনিক ডিজিটাল ইনভাইটেশন ওয়েবসাইট",
  tagline_en:
    "Modern digital invitation websites for weddings, birthdays and the days that matter",
  colors: {
    maroon: "#4A0E1C",
    burgundy: "#2D0811",
    champagne: "#E2C275",
    gold: "#C8A252",
    ivory: "#FAF5EB",
    ink: "#1F1619",
  },
} as const;

/* ------------------------------------------------------------------ *
 * Slugs
 * ------------------------------------------------------------------ */

export const DEMO_SLUGS = {
  wedding: "rony-sadia",
  birthday_invite: "arian-5th",
  birthday_wish: "happy-bday-tania",
} as const;

export const DEMO_SLUG_LIST: readonly string[] = Object.values(DEMO_SLUGS);

export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 60;

/**
 * Top-level path segments owned by the app itself. A client invitation can
 * never take one of these as its slug because `/[slug]` lives at the root.
 */
export const RESERVED_SLUGS: readonly string[] = [
  "admin",
  "api",
  "og",
  "uploads",
  "demo",
  "brand",
  "assets",
  "audio",
  "invitations",
  "static",
  "public",
  "_next",
  "next",
  "favicon.ico",
  "icon",
  "apple-icon",
  "robots.txt",
  "sitemap.xml",
  "manifest.webmanifest",
  "opengraph-image",
  "twitter-image",
  "login",
  "logout",
  "settings",
  "new",
  "edit",
  "preview",
  "pricing",
  "about",
  "contact",
  "terms",
  "privacy",
  "help",
  "www",
];

/* ------------------------------------------------------------------ *
 * Limits (enforced by validation on both client and server)
 * ------------------------------------------------------------------ */

export const LIMITS = {
  title: 120,
  name: 80,
  shortText: 160,
  message: 1200,
  letter: 6000,
  surpriseNote: 600,
  address: 300,
  url: 600,
  adminNote: 1000,
  caption: 120,
  events: 8,
  gallery: 24,
  story: 8,
  highlights: 10,
  candlesMin: 1,
  candlesMax: 7,
  wishName: 60,
  wishMessage: 500,
  guestCountMax: 20,
  /** Newest wishes embedded in / returned for a public page. */
  publicWishes: 120,
  /** `wish.signature_closing`, e.g. "ভালোবাসাসহ —" / "ইতি,". */
  signatureClosing: 40,
  /** `wish.voice_srt` — raw SubRip text (a 4-minute narration is ~7k characters). */
  voiceSrt: 40_000,
} as const;

/* ------------------------------------------------------------------ *
 * Uploads
 * ------------------------------------------------------------------ */

export const UPLOAD = {
  /** Client-side canvas compression target (longest edge, px). */
  maxDimension: 1400,
  /** WebP quality used in the browser (0–1). */
  clientQuality: 0.82,
  /** Hard server-side cap for one request body. Stays under Vercel's 4.5 MB limit. */
  maxBytes: 4 * 1024 * 1024,
  acceptedMime: ["image/webp", "image/jpeg", "image/png"] as const,
  /** Public URL prefix of locally stored files (`public/uploads`). */
  localUrlPrefix: "/uploads",
  /** Supabase Storage bucket. */
  bucket: "invitations",
  /**
   * Voiceover recordings (`wish.voice_url`). Stored as uploaded — no
   * re-encoding — so the cap is the same request-body ceiling as images
   * (a 4-minute 128 kbps mono MP3 is ~3.8 MB). Longer recordings can be
   * hosted elsewhere and pasted as a link.
   */
  audio: {
    maxBytes: 4 * 1024 * 1024,
    /** Canonical content type stored for each accepted format (sniffed from the bytes, never trusted from the client). */
    types: {
      mp3: "audio/mpeg",
      m4a: "audio/mp4",
      wav: "audio/wav",
    },
    /** `accept` attribute for the studio's file picker. */
    accept: ".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/x-wav",
  },
  /** Subtitles are read in the browser straight into `wish.voice_srt`; never uploaded. */
  srt: {
    maxBytes: 200 * 1024,
    accept: ".srt,.vtt,text/plain,application/x-subrip",
  },
} as const;

/* ------------------------------------------------------------------ *
 * Auth
 * ------------------------------------------------------------------ */

export const AUTH = {
  cookieName: "pc_admin_session",
  /** Session lifetime in seconds (7 days). */
  sessionMaxAge: 60 * 60 * 24 * 7,
  /** Accepted only in development when ADMIN_PASSWORD is not set. */
  devFallbackPassword: "priyochithi2026",
  loginPath: "/admin/login",
  homePath: "/admin",
} as const;

/* ------------------------------------------------------------------ *
 * Cache tags (Cache Components — see lib/data)
 * ------------------------------------------------------------------ */

export const CACHE_TAGS = {
  /** Site settings (prices, WhatsApp number, domain). */
  settings: "settings",
  /** Any invitation list (landing showcase). */
  invitations: "invitations",
  /** One invitation's public content. */
  invitation: (slug: string) => `invitation:${slug}`,
  /** One invitation's public wish wall. */
  wishes: (slug: string) => `wishes:${slug}`,
} as const;

/* ------------------------------------------------------------------ *
 * Pricing packages
 * ------------------------------------------------------------------ */

export interface PackageDefinition {
  id: PackageId;
  name_bn: string;
  name_en: string;
  /** One-line Bengali pitch under the name. */
  blurb_bn: string;
  default_price: number;
  features_bn: readonly string[];
  /** Visually highlighted on the pricing section. */
  featured: boolean;
}

export const PACKAGES: readonly PackageDefinition[] = [
  {
    id: "birthday_wish",
    name_bn: "জন্মদিনের শুভেচ্ছা পেজ",
    name_en: "Birthday Wish Page",
    blurb_bn: "প্রিয় মানুষটির জন্য মনের কথায় লেখা একটি চিঠি",
    default_price: 200,
    features_bn: [
      "খাম খুলে চিঠি পড়ার অভিজ্ঞতা",
      "পোলারয়েড স্মৃতির গ্যালারি",
      "মোমবাতি নিভিয়ে সারপ্রাইজ নোট",
      "মিষ্টি আবহসংগীত",
    ],
    featured: false,
  },
  {
    id: "birthday_invite",
    name_bn: "জন্মদিনের নিমন্ত্রণ",
    name_en: "Birthday Invitation",
    blurb_bn: "ছোট্ট সোনামণি বা প্রিয়জনের জন্মদিনের রঙিন নিমন্ত্রণ",
    default_price: 400,
    features_bn: [
      "খাম খুলতেই কনফেটির উৎসব",
      "লাইভ কাউন্টডাউন",
      "গুগল ম্যাপ ও ক্যালেন্ডার",
      "RSVP ও শুভেচ্ছা ওয়াল",
    ],
    featured: false,
  },
  {
    id: "wedding_standard",
    name_bn: "স্ট্যান্ডার্ড বিয়ের নিমন্ত্রণ",
    name_en: "Standard Wedding Invite",
    blurb_bn: "ছিমছাম, রুচিশীল একটি পূর্ণাঙ্গ বিয়ের নিমন্ত্রণপত্র",
    default_price: 700,
    features_bn: [
      "বর-কনে ও পরিবারের পরিচিতি",
      "অনুষ্ঠানের সময়সূচি ও ম্যাপ",
      "লাইভ কাউন্টডাউন",
      "RSVP ও শুভেচ্ছা ওয়াল",
      "হোয়াটসঅ্যাপে ছবিসহ লিংক প্রিভিউ",
    ],
    featured: false,
  },
  {
    id: "wedding_royal",
    name_bn: "রয়্যাল প্রিমিয়াম ওয়েডিং",
    name_en: "Royal Premium Wedding",
    blurb_bn: "হলুদ থেকে বৌভাত — পুরো আয়োজন এক রাজকীয় চিঠিতে",
    default_price: 1500,
    features_bn: [
      "গায়ে হলুদ, বিয়ে ও বৌভাত — সব অনুষ্ঠান",
      "দুজনের গল্প ও ফটো গ্যালারি",
      "দুটি প্রিমিয়াম থিম থেকে পছন্দ",
      "নিজের পছন্দের আবহসংগীত",
      "অতিথি তালিকা (RSVP) এক্সপোর্ট",
      "অগ্রাধিকার ভিত্তিতে ডেলিভারি",
    ],
    featured: true,
  },
];

export const DEFAULT_PRICES: Record<PackageId, number> = {
  birthday_wish: 200,
  birthday_invite: 400,
  wedding_standard: 700,
  wedding_royal: 1500,
};

/** Used until the admin saves real values in /admin/settings. */
export const DEFAULT_SETTINGS: SiteSettings = {
  whatsapp_number: "8801302170212",
  facebook_url: "https://www.facebook.com/priyochithibd",
  domain: BRAND.domain,
  prices: DEFAULT_PRICES,
  updated_at: "2026-01-01T00:00:00.000Z",
};
