"use client";

import { CalendarClock, X } from "lucide-react";
import { Button, Field, IconButton, Input, Switch, Textarea } from "@/components/ui";
import { useNow } from "@/lib/hooks/use-now";
import { dhakaToEpochMs, formatBnDateTimeFromIso } from "@/lib/bn";
import { LIMITS } from "@/lib/constants";
import type { StudioDraft } from "./model";
import { SlugField } from "./slug-field";

export interface BasicsFieldsProps {
  draft: StudioDraft;
  autoSlug: boolean;
  autoTitle: boolean;
  suggestedTitle: string;
  onTitle: (title: string) => void;
  onUseSuggestedTitle: () => void;
  onSlug: (slug: string) => void;
  onRegenerateSlug: () => void;
  onChange: (patch: Partial<Pick<StudioDraft, "is_active" | "expires_local" | "admin_note">>) => void;
  errors: Record<string, string>;
  domain: string;
  savedSlug: string | null;
  savedId: string | undefined;
  isDemo: boolean;
}

/** `YYYY-MM-DDTHH:mm` (Dhaka) → ISO, for the human-readable confirmation under the field. */
function localToIso(local: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(local);
  if (!match) return null;
  const ms = dhakaToEpochMs(match[1], match[2]);
  return ms === null ? null : new Date(ms).toISOString();
}

export function BasicsFields({
  draft,
  autoSlug,
  autoTitle,
  suggestedTitle,
  onTitle,
  onUseSuggestedTitle,
  onSlug,
  onRegenerateSlug,
  onChange,
  errors,
  domain,
  savedSlug,
  savedId,
  isDemo,
}: BasicsFieldsProps) {
  const expiresIso = localToIso(draft.expires_local);
  // Null until hydrated, so the server HTML and the first client render agree.
  const nowMs = useNow(60_000);
  const expiryPassed = expiresIso !== null && nowMs !== null && Date.parse(expiresIso) <= nowMs;

  return (
    <div className="space-y-6">
      <Field
        label="Internal title · শিরোনাম"
        required
        error={errors.title}
        hint={
          autoTitle
            ? "Only you see this on the dashboard. Filled in from the names until you change it."
            : "Only you see this on the dashboard."
        }
        labelAction={
          !autoTitle && suggestedTitle && suggestedTitle !== draft.title ? (
            <Button variant="ghost" size="sm" onClick={onUseSuggestedTitle} className="-my-2 -me-2">
              Use names
            </Button>
          ) : null
        }
      >
        <Input
          name="title"
          lang="bn"
          value={draft.title}
          maxLength={LIMITS.title}
          placeholder="Filled in from the names"
          onChange={(event) => onTitle(event.target.value)}
        />
      </Field>

      <SlugField
        slug={draft.slug}
        auto={autoSlug}
        onChange={onSlug}
        onRegenerate={onRegenerateSlug}
        domain={domain}
        savedSlug={savedSlug}
        exceptId={savedId}
        locked={isDemo}
        error={errors.slug}
      />

      <div className="rounded-xl border border-gold-500/25 bg-ivory-50 px-4 py-1">
        <Switch
          name="is_active"
          checked={draft.is_active}
          onCheckedChange={(checked) => onChange({ is_active: checked })}
          label={
            draft.is_active
              ? expiryPassed
                ? "Switched on · চালু"
                : "Link is live · চালু"
              : "Link is paused · বন্ধ"
          }
          description={
            draft.is_active
              ? expiryPassed
                ? "The expiry date below has passed, so guests see the “closed” letter."
                : "Guests can open the page."
              : "Guests see a gentle “this invitation is resting” letter instead."
          }
        />
      </div>

      <Field
        label="Expires · মেয়াদ"
        optionalText="optional"
        error={errors.expires_at}
        hint={
          expiresIso
            ? expiryPassed
              ? `Closed on ${formatBnDateTimeFromIso(expiresIso)} (Dhaka time). Guests now see the “closed” letter — move or clear the date to reopen it.`
              : `Closes on ${formatBnDateTimeFromIso(expiresIso)} (Dhaka time).`
            : "Dhaka time. Leave empty to keep the link open forever."
        }
      >
        <Input
          name="expires_at"
          type="datetime-local"
          value={draft.expires_local}
          onChange={(event) => onChange({ expires_local: event.target.value })}
          leading={<CalendarClock />}
          trailing={
            draft.expires_local ? (
              <IconButton
                variant="ghost"
                size="sm"
                icon={<X />}
                aria-label="Clear expiry"
                onClick={() => onChange({ expires_local: "" })}
              />
            ) : null
          }
        />
      </Field>

      <Field
        label="Private note · নোট"
        optionalText="only you see this"
        error={errors.admin_note}
        hint="Client phone, package, payment status…"
      >
        <Textarea
          name="admin_note"
          rows={3}
          maxLength={LIMITS.adminNote}
          showCount
          value={draft.admin_note}
          onChange={(event) => onChange({ admin_note: event.target.value })}
        />
      </Field>
    </div>
  );
}
