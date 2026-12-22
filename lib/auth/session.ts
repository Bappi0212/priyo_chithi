import { AUTH } from "../constants";

/**
 * Admin session tokens and password checks.
 *
 * Pure Web Crypto, no `next/headers` import: the same module runs inside
 * `proxy.ts` and inside Route Handlers / Server Components.
 *
 * Token format: `base64url(JSON payload) + "." + base64url(HMAC-SHA256)`.
 */

export interface AuthConfig {
  /** `ADMIN_PASSWORD` is set to a non-empty value. */
  passwordConfigured: boolean;
  /** No password is configured and the development fallback is being accepted. */
  devFallbackActive: boolean;
  /** Someone can currently sign in (a password is configured or the dev fallback is active). */
  loginEnabled: boolean;
}

interface SessionPayload {
  /** Issued at, epoch seconds. */
  iat: number;
  /** Expires at, epoch seconds. */
  exp: number;
}

const KEY_CONTEXT = "priyochithi:admin-session:v1:";

const encoder = new TextEncoder();

/**
 * Unicode NFC, so a Bangla password matches however it was typed or pasted:
 * letters such as "য়" can arrive as one code point or as a base letter plus
 * nukta, and the two forms must compare equal.
 */
function normalizePassword(value: string): string {
  return value.normalize("NFC");
}

/**
 * The password that currently opens the admin panel, or `null` when login is
 * disabled. The publicly known fallback is only ever honoured by `next dev`;
 * a deployment without `ADMIN_PASSWORD` fails closed.
 */
function resolveAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD;
  if (configured !== undefined && configured.trim() !== "") {
    return normalizePassword(configured);
  }
  if (process.env.NODE_ENV === "development") return AUTH.devFallbackPassword;
  return null;
}

export function getAuthConfig(): AuthConfig {
  const configured = (process.env.ADMIN_PASSWORD ?? "").trim() !== "";
  const devFallbackActive =
    !configured && process.env.NODE_ENV === "development";
  return {
    passwordConfigured: configured,
    devFallbackActive,
    loginEnabled: configured || devFallbackActive,
  };
}

/* ------------------------------------------------------------------ *
 * Encoding helpers
 * ------------------------------------------------------------------ */

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) return null;
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  try {
    const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function sha256(value: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

/** Compare two byte arrays without short-circuiting on the first difference. */
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

async function getSigningKey(password: string): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  const material =
    secret !== undefined && secret.trim() !== ""
      ? encoder.encode(secret)
      : await sha256(KEY_CONTEXT + password);
  return crypto.subtle.importKey(
    "raw",
    material,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

/** Constant-time password check. Always `false` while login is disabled. */
export async function checkAdminPassword(candidate: string): Promise<boolean> {
  const expected = resolveAdminPassword();
  if (expected === null) return false;
  const [a, b] = await Promise.all([
    sha256(normalizePassword(candidate)),
    sha256(expected),
  ]);
  return constantTimeEqual(a, b);
}

/** Signs a new session token, or `null` when login is disabled. */
export async function createSessionToken(
  nowMs: number = Date.now(),
): Promise<string | null> {
  const password = resolveAdminPassword();
  if (password === null) return null;
  const iat = Math.floor(nowMs / 1000);
  const payload: SessionPayload = { iat, exp: iat + AUTH.sessionMaxAge };
  const body = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getSigningKey(password);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return `${body}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

/** `true` for a correctly signed, unexpired token. Never throws. */
export async function verifySessionToken(
  token: string | null | undefined,
  nowMs: number = Date.now(),
): Promise<boolean> {
  if (!token || token.length > 512) return false;
  const password = resolveAdminPassword();
  if (password === null) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [body, signature] = parts;
  const signatureBytes = base64UrlToBytes(signature);
  const payloadBytes = base64UrlToBytes(body);
  if (!signatureBytes || !payloadBytes) return false;

  try {
    const key = await getSigningKey(password);
    // `subtle.verify` compares the MAC in constant time.
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encoder.encode(body),
    );
    if (!valid) return false;

    const payload: unknown = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (typeof payload !== "object" || payload === null) return false;
    const { iat, exp } = payload as Partial<SessionPayload>;
    if (typeof iat !== "number" || typeof exp !== "number") return false;
    const nowSeconds = Math.floor(nowMs / 1000);
    return exp > nowSeconds && iat <= nowSeconds + 60;
  } catch {
    return false;
  }
}

/** Cookie attributes for the session cookie (`maxAge: 0` clears it). */
export function sessionCookieOptions(secure: boolean, maxAge: number = AUTH.sessionMaxAge) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge,
  };
}

/** `true` when the request reached the server over https (directly or via a proxy). */
export function isSecureRequest(request: {
  url: string;
  headers: Headers;
}): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.toLowerCase() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * A safe post-login destination: only paths inside `/admin` (never the login
 * page itself, never protocol-relative or absolute URLs). Falls back to the admin home.
 */
export function sanitizeNextPath(next: string | null | undefined): string {
  if (!next || next.length > 300) return AUTH.homePath;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return AUTH.homePath;
  }
  if (/[\u0000-\u001f]/.test(next)) return AUTH.homePath;
  const isAdminPath = next === AUTH.homePath || next.startsWith(`${AUTH.homePath}/`) || next.startsWith(`${AUTH.homePath}?`);
  if (!isAdminPath) return AUTH.homePath;
  const pathOnly = next.split(/[?#]/)[0];
  if (pathOnly === AUTH.loginPath || pathOnly === `${AUTH.loginPath}/`) {
    return AUTH.homePath;
  }
  return next;
}
