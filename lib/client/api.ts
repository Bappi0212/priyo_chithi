import type { ApiResult } from "@/lib/types";

export interface ApiFetchInit {
  method?: string;
  /** Serialised as JSON with `Content-Type: application/json`. */
  json?: unknown;
  /** Raw body (e.g. `FormData`). Ignored when `json` is given. */
  body?: BodyInit;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

const NETWORK_MESSAGE =
  "ইন্টারনেট সংযোগে সমস্যা হয়েছে। সংযোগ দেখে আবার চেষ্টা করুন।";
const BAD_RESPONSE_MESSAGE =
  "সার্ভার থেকে সঠিক উত্তর পাওয়া যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।";
const ABORT_MESSAGE = "অনুরোধটি বাতিল করা হয়েছে।";

function isApiResult(value: unknown): value is ApiResult<unknown> {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { ok?: unknown; data?: unknown; error?: unknown };
  if (candidate.ok === true) return "data" in candidate;
  if (candidate.ok === false) {
    const error = candidate.error as { code?: unknown; message?: unknown } | null;
    return (
      typeof error === "object" &&
      error !== null &&
      typeof error.code === "string" &&
      typeof error.message === "string"
    );
  }
  return false;
}

/**
 * `fetch` for the app's own JSON API. It always resolves: network failures and
 * responses that are not an `ApiResult` envelope become
 * `{ ok: false, error: { code: "network_error" | "bad_response" | "aborted", … } }`.
 */
export async function apiFetch<T>(
  input: string,
  init: ApiFetchInit = {},
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...init.headers,
  };
  let body: BodyInit | undefined = init.body;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  }

  let response: Response;
  try {
    response = await fetch(input, {
      method: init.method ?? (body === undefined ? "GET" : "POST"),
      headers,
      body,
      signal: init.signal,
      credentials: "same-origin",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { ok: false, error: { code: "aborted", message: ABORT_MESSAGE } };
    }
    return {
      ok: false,
      error: { code: "network_error", message: NETWORK_MESSAGE },
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      error: {
        code: "bad_response",
        message:
          response.status === 413
            ? "ফাইলটি অনেক বড় — আরও ছোট আকারের ফাইল দিন।"
            : BAD_RESPONSE_MESSAGE,
      },
    };
  }

  if (!isApiResult(payload)) {
    return {
      ok: false,
      error: { code: "bad_response", message: BAD_RESPONSE_MESSAGE },
    };
  }
  return payload as ApiResult<T>;
}

/** The message to show the user for a failed result (`""` for a successful one). */
export function getErrorMessage(result: ApiResult<unknown>): string {
  if (result.ok) return "";
  const first = result.error.fields
    ? Object.values(result.error.fields).find(Boolean)
    : undefined;
  return result.error.message || first || BAD_RESPONSE_MESSAGE;
}
