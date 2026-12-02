import "server-only";

import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { zodErrorToFields } from "../validation";
import { isSlugTakenError, isStorageUnavailableError } from "./errors";
import type { ApiError, ApiResult } from "../types";

/**
 * JSON plumbing shared by every Route Handler: the `ApiResult` envelope,
 * body parsing with a size cap, and the mapping from domain errors to HTTP.
 * All JSON responses are `no-store` — they are either private or must be fresh.
 */

const NO_STORE = { "Cache-Control": "no-store" } as const;

export function jsonOk<T>(
  data: T,
  status = 200,
  headers?: HeadersInit,
): NextResponse<ApiResult<T>> {
  return NextResponse.json<ApiResult<T>>(
    { ok: true, data },
    { status, headers: { ...NO_STORE, ...Object.fromEntries(new Headers(headers)) } },
  );
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  options: { fields?: Record<string, string>; headers?: HeadersInit } = {},
): NextResponse<ApiResult<never>> {
  const error: ApiError = { code, message };
  if (options.fields) error.fields = options.fields;
  return NextResponse.json<ApiResult<never>>(
    { ok: false, error },
    {
      status,
      headers: { ...NO_STORE, ...Object.fromEntries(new Headers(options.headers)) },
    },
  );
}

export function validationFailed(
  error: Parameters<typeof zodErrorToFields>[0],
  message = "Some fields need attention.",
): NextResponse<ApiResult<never>> {
  const fields = zodErrorToFields(error);
  return jsonError(400, "validation_failed", message, { fields });
}

/** Maps domain errors to HTTP; anything unexpected is logged and reported generically. */
export function handleRouteError(
  error: unknown,
  context: string,
): NextResponse<ApiResult<never>> {
  // Let Next.js control-flow signals through (prerender bail-outs, redirects, notFound).
  unstable_rethrow(error);
  if (isSlugTakenError(error)) {
    return jsonError(409, "slug_taken", "This link is already used by another invitation.", {
      fields: { slug: "এই লিংকটি আগে থেকেই ব্যবহৃত হচ্ছে" },
    });
  }
  if (isStorageUnavailableError(error)) {
    console.error(`[${context}] storage unavailable:`, error.message);
    return jsonError(503, "storage_unavailable", error.message);
  }
  console.error(`[${context}]`, error);
  return jsonError(500, "internal_error", "Something went wrong on the server.");
}

type BodyResult =
  | { ok: true; value: unknown }
  | { ok: false; response: NextResponse<ApiResult<never>> };

/** Reads a JSON body, refusing anything larger than `maxBytes` before it is fully buffered. */
export async function readJsonBody(
  request: Request,
  maxBytes: number,
  messages: { tooLarge: string; invalid: string } = {
    tooLarge: "The request body is too large.",
    invalid: "The request body must be valid JSON.",
  },
): Promise<BodyResult> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, response: jsonError(413, "payload_too_large", messages.tooLarge) };
  }

  let text = "";
  if (request.body) {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let received = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > maxBytes) {
          await reader.cancel();
          return {
            ok: false,
            response: jsonError(413, "payload_too_large", messages.tooLarge),
          };
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    } catch {
      return { ok: false, response: jsonError(400, "invalid_body", messages.invalid) };
    }
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: jsonError(400, "invalid_body", messages.invalid) };
  }
}

export const ADMIN_BODY_LIMIT = 256 * 1024;

type ParseResult<S extends z.ZodType> =
  | { ok: true; data: z.output<S> }
  | { ok: false; response: NextResponse<ApiResult<never>> };

/** Reads and validates a JSON body in one step. */
export async function parseJsonBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  maxBytes: number = ADMIN_BODY_LIMIT,
): Promise<ParseResult<S>> {
  const body = await readJsonBody(request, maxBytes);
  if (!body.ok) return body;
  const parsed = schema.safeParse(body.value);
  if (!parsed.success) return { ok: false, response: validationFailed(parsed.error) };
  return { ok: true, data: parsed.data };
}
