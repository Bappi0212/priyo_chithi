import { submitWish } from "@/lib/data/mutations";
import { getPublicInvitationView } from "@/lib/data/public";
import { getAvailability } from "@/lib/invitation";
import { handleRouteError, jsonError, jsonOk, readJsonBody } from "@/lib/server/api";
import { createRateLimiter } from "@/lib/server/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/server/request";
import { isValidSlug } from "@/lib/slug";
import type { GuestWish } from "@/lib/types";
import { WISH_MESSAGES, wishSubmissionSchema } from "@/lib/validation";

/** 5 per minute and 30 per hour per client IP. */
const wishLimiter = createRateLimiter("wishes", [
  { limit: 5, windowMs: 60 * 1000 },
  { limit: 30, windowMs: 60 * 60 * 1000 },
]);

/** A human needs a moment to write; anything faster is treated as a bot. */
const MIN_ELAPSED_MS = 2500;
const BODY_LIMIT = 8 * 1024;

const MESSAGES = {
  notFound: "এই নিমন্ত্রণপত্রটি খুঁজে পাওয়া যায়নি।",
  closed: "এই পাতায় এখন আর শুভেচ্ছা নেওয়া হচ্ছে না।",
  duplicate: "আপনার এই শুভেচ্ছাটি এইমাত্র পাঠানো হয়েছে।",
  rateLimited: "অল্প সময়ে অনেকবার পাঠানো হয়েছে। একটু পরে আবার চেষ্টা করুন।",
  tooLarge: "বার্তাটি অনেক বড় হয়ে গেছে। একটু ছোট করে লিখুন।",
  server: "এখন শুভেচ্ছাটি পাঠানো গেল না। একটু পরে আবার চেষ্টা করুন।",
} as const;

export async function GET(request: Request): Promise<Response> {
  try {
    const slug = new URL(request.url).searchParams.get("slug") ?? "";
    if (!isValidSlug(slug)) return jsonError(404, "not_found", MESSAGES.notFound);

    // Served from the page's own cached reader (tagged wishes(slug), which
    // submitWish and deleteWish revalidate), so polling tabs do not each hit
    // the database. The client merges by id and ignores failed polls.
    const view = await getPublicInvitationView(slug);
    if (
      !view ||
      view.availability !== "live" ||
      !view.invitation.content.wishes_enabled ||
      getAvailability(view.invitation, Date.now()) !== "live"
    ) {
      return jsonError(404, "not_found", MESSAGES.notFound);
    }
    return jsonOk({ wishes: view.wishes });
  } catch (error) {
    return guestFacing(handleRouteError(error, "api/wishes GET"));
  }
}

/** Guests only ever see a short Bengali sentence, never admin-facing storage details. */
function guestFacing(response: Response): Response {
  return response.status >= 500
    ? jsonError(response.status, "unavailable", MESSAGES.server)
    : response;
}

export async function POST(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request)) {
      return jsonError(403, "forbidden_origin", MESSAGES.server);
    }

    const decision = wishLimiter.consume(getClientIp(request));
    if (!decision.allowed) {
      return jsonError(429, "rate_limited", MESSAGES.rateLimited, {
        headers: { "Retry-After": String(decision.retryAfterSeconds) },
      });
    }

    const body = await readJsonBody(request, BODY_LIMIT, {
      tooLarge: MESSAGES.tooLarge,
      invalid: WISH_MESSAGES.invalid,
    });
    if (!body.ok) return body.response;

    const parsed = wishSubmissionSchema.safeParse(body.value);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
        if (!(key in fields)) fields[key] = issue.message;
      }
      const message = Object.values(fields)[0] ?? WISH_MESSAGES.invalid;
      return jsonError(400, "validation_failed", message, { fields });
    }
    const { hp, elapsed_ms: elapsedMs, ...submission } = parsed.data;

    // Honeypot filled or sent faster than a person can type: look like success, store nothing.
    if (hp.trim() !== "" || elapsedMs < MIN_ELAPSED_MS) {
      const decoy: GuestWish = {
        id: "pending",
        invitation_id: "",
        name: submission.name,
        attending: submission.attending,
        guest_count: submission.guest_count,
        message: submission.message,
        created_at: new Date().toISOString(),
      };
      return jsonOk({ wish: decoy }, 201);
    }

    const result = await submitWish(submission);
    if (!result.ok) {
      switch (result.reason) {
        case "duplicate":
          return jsonError(409, "duplicate", MESSAGES.duplicate);
        case "empty":
          return jsonError(400, "validation_failed", WISH_MESSAGES.nothingToSend, {
            fields: { message: WISH_MESSAGES.nothingToSend },
          });
        case "closed":
          return jsonError(404, "not_found", MESSAGES.closed);
        default:
          return jsonError(404, "not_found", MESSAGES.notFound);
      }
    }
    return jsonOk({ wish: result.wish }, 201);
  } catch (error) {
    return guestFacing(handleRouteError(error, "api/wishes POST"));
  }
}
