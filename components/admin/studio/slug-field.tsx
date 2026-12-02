"use client";

import { CircleAlert, CircleCheck, Link2, Lock, RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Field, Input, Spinner } from "@/components/ui";
import { apiFetch } from "@/lib/client/api";
import { displayLink } from "@/lib/site";
import { getSlugProblem, SLUG_PROBLEM_MESSAGES } from "@/lib/slug";
import { cn } from "@/lib/utils";

interface SlugCheckResponse {
  slug: string;
  available: boolean;
  problem: string | null;
  message: string;
}

interface CheckResult {
  slug: string;
  status: "available" | "taken" | "error";
  message: string;
}

type SlugStatus =
  | { kind: "empty" }
  | { kind: "problem"; message: string }
  | { kind: "current" }
  | { kind: "checking" }
  | { kind: "available"; message: string }
  | { kind: "taken"; message: string }
  | { kind: "error" };

const CHECK_DELAY_MS = 350;

/**
 * Debounced uniqueness check against `/api/admin/slug-check`. A new slug
 * cancels the pending timer and aborts the request still in flight, so a
 * stale answer can never overwrite a fresh one. "Checking" is derived (the
 * last answer belongs to a different slug), not stored.
 */
function useSlugStatus(slug: string, exceptId: string | undefined, savedSlug: string | null): SlugStatus {
  const problem = slug ? getSlugProblem(slug) : null;
  const shouldCheck = slug !== "" && problem === null && slug !== savedSlug;
  const [result, setResult] = useState<CheckResult | null>(null);

  useEffect(() => {
    if (!shouldCheck) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({ slug });
      if (exceptId) params.set("exceptId", exceptId);
      const response = await apiFetch<SlugCheckResponse>(`/api/admin/slug-check?${params}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setResult({ slug, status: "error", message: response.error.message });
        return;
      }
      setResult({
        slug,
        status: response.data.available ? "available" : "taken",
        message: response.data.message,
      });
    }, CHECK_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [slug, exceptId, shouldCheck]);

  if (!slug) return { kind: "empty" };
  if (problem) return { kind: "problem", message: SLUG_PROBLEM_MESSAGES[problem] };
  if (slug === savedSlug) return { kind: "current" };
  if (!result || result.slug !== slug) return { kind: "checking" };
  if (result.status === "error") return { kind: "error" };
  return { kind: result.status, message: result.message };
}

export interface SlugFieldProps {
  slug: string;
  auto: boolean;
  onChange: (slug: string) => void;
  onRegenerate: () => void;
  domain: string;
  /** Saved slug when editing an existing invitation. */
  savedSlug: string | null;
  exceptId?: string;
  locked?: boolean;
  error?: string;
}

/** The link field: auto suggestion, instant validation, uniqueness and a live link preview. */
export function SlugField({
  slug,
  auto,
  onChange,
  onRegenerate,
  domain,
  savedSlug,
  exceptId,
  locked = false,
  error,
}: SlugFieldProps) {
  const status = useSlugStatus(slug, exceptId, savedSlug);
  const changedFromSaved = savedSlug !== null && slug !== savedSlug;
  // A server-side error (e.g. "taken" at save time) wins over the live state.
  const shownError =
    error ?? (status.kind === "problem" || status.kind === "taken" ? status.message : undefined);

  return (
    <Field
      label="Page link · লিংক"
      required
      error={shownError}
      labelAction={
        locked ? null : auto ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-2.5 py-0.5 text-[15px] leading-[1.5] font-medium text-gold-800">
            Auto
          </span>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw />}
            onClick={onRegenerate}
            className="-my-2 -me-2"
          >
            Regenerate
          </Button>
        )
      }
      hint={
        <span className="block space-y-1.5">
          <span className="flex items-start gap-1.5">
            <Link2 aria-hidden="true" className="mt-1 size-4 shrink-0 text-gold-600" />
            <span className="min-w-0 break-all text-ink-700">
              {displayLink(domain, slug || "your-link")}
            </span>
          </span>
          <SlugStatusLine status={status} auto={auto} locked={locked} />
          {changedFromSaved && !locked ? (
            <span className="flex items-start gap-1.5 text-amber-800">
              <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
              <span>
                Changing the link breaks every link already shared — old links will show
                &ldquo;not found&rdquo;.
              </span>
            </span>
          ) : null}
        </span>
      }
    >
      <Input
        name="slug"
        value={slug}
        disabled={locked}
        onChange={(event) => onChange(event.target.value.toLowerCase().replace(/\s+/g, "-"))}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        inputMode="url"
        placeholder="rony-sadia"
        leading={locked ? <Lock /> : <span aria-hidden="true">/</span>}
        trailing={<SlugStatusIcon status={status} />}
      />
    </Field>
  );
}

function SlugStatusIcon({ status }: { status: SlugStatus }) {
  if (status.kind === "checking") return <Spinner size="1.1rem" label="Checking link" />;
  if (status.kind === "available" || status.kind === "current") {
    return <CircleCheck aria-hidden="true" className="text-emerald-700" />;
  }
  if (status.kind === "taken" || status.kind === "problem") {
    return <CircleAlert aria-hidden="true" className="text-red-700" />;
  }
  return null;
}

function SlugStatusLine({
  status,
  auto,
  locked,
}: {
  status: SlugStatus;
  auto: boolean;
  locked: boolean;
}) {
  let text: string | null = null;
  let tone = "text-ink-500";
  if (locked) {
    text = "Showcase pages keep their link — the landing page links to it.";
  } else if (status.kind === "empty") {
    text = auto
      ? "Type the names below and a link is suggested automatically."
      : "Lowercase English letters, numbers and hyphens.";
  } else if (status.kind === "checking") {
    text = "Checking availability…";
  } else if (status.kind === "available") {
    text = `${status.message} · available`;
    tone = "text-emerald-700";
  } else if (status.kind === "current") {
    text = "Current link of this page.";
  } else if (status.kind === "error") {
    text = "Could not check right now — it will be checked again on save.";
    tone = "text-amber-800";
  }
  if (!text) return null;
  return (
    <span role="status" className={cn("block", tone)}>
      {text}
    </span>
  );
}
