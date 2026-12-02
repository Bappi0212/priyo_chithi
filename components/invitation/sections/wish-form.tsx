"use client";

import { motion } from "framer-motion";
import { Check, Feather, HeartHandshake, Info, Send } from "lucide-react";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, Field, Input, NumberStepper, Textarea } from "@/components/ui";
import { toneText } from "@/components/ui/tone";
import type { ExperienceMode } from "@/components/invitation/types";
import { apiFetch, getErrorMessage } from "@/lib/client/api";
import { LIMITS } from "@/lib/constants";
import { hasEvents, normalizeWish } from "@/lib/invitation";
import type { GuestWish, PublicInvitation, Tradition } from "@/lib/types";
import { cn } from "@/lib/utils";
import { wishSubmissionSchema, zodErrorToFields } from "@/lib/validation";
import { EASE_LUXE, usePrefersReducedMotion } from "./reveal";

export interface WishFormProps {
  invitation: PublicInvitation;
  mode: ExperienceMode;
  /** Called with the stored wish after a successful submission. */
  onSubmitted?: (wish: GuestWish) => void;
  className?: string;
}

type Choice = "yes" | "no" | null;
type SentKind = "yes" | "no" | "wish";
type FieldErrors = Partial<Record<"name" | "attending" | "guest_count" | "message", string>>;

const MESSAGES = {
  duplicate: "এই শুভেচ্ছাটি একটু আগেই পৌঁছে গেছে — একই বার্তা আবার পাঠানোর দরকার নেই।",
  rateLimited: "অল্প সময়ে অনেকবার পাঠানো হয়েছে। একটু বিরতি দিয়ে আবার চেষ্টা করুন।",
  preview: "এটি প্রিভিউ — আসল পাতায় অতিথিদের শুভেচ্ছা এখানেই জমা হবে।",
  thanks: "ধন্যবাদ! আপনার শুভেচ্ছা পৌঁছে গেছে",
} as const;

const PLACEHOLDERS = {
  birthday_invite: "জন্মদিনের ছোট্ট মানুষটির জন্য দুটি লাইনের শুভেচ্ছা লিখুন…",
  birthday_wish: "মনের কথাগুলো এখানে লিখে ফেলুন…",
} as const;

/** A wedding guest's blessing is named the way the couple's tradition names it. */
const WEDDING_PLACEHOLDERS: Record<Tradition, string> = {
  islamic: "নবদম্পতির জন্য আপনার দোয়া ও ভালোবাসা লিখুন…",
  hindu: "নবদম্পতির জন্য আপনার আশীর্বাদ ও ভালোবাসা লিখুন…",
  universal: "নবদম্পতির জন্য আপনার শুভকামনা ও ভালোবাসা লিখুন…",
};

function placeholderFor(invitation: PublicInvitation): string {
  return invitation.type === "wedding"
    ? WEDDING_PLACEHOLDERS[invitation.content.wedding.tradition] ?? WEDDING_PLACEHOLDERS.universal
    : PLACEHOLDERS[invitation.type];
}

/*
 * The submit button disappears with the form, so focus would fall back to
 * <body>; the thank-you view takes it instead (it mounts only after a send).
 */
function focusOnMount(node: HTMLDivElement | null) {
  node?.focus({ preventScroll: true });
}

/** Wish-wall form: name, optional RSVP (attendance + guest count) and a message. */
export function WishForm({ invitation, mode, onSubmitted, className }: WishFormProps) {
  const formId = useId();
  const reduced = usePrefersReducedMotion();
  const rsvp = invitation.content.rsvp_enabled && hasEvents(invitation.type);

  const [name, setName] = useState("");
  const [choice, setChoice] = useState<Choice>(null);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<SentKind | null>(null);
  const startedAt = useRef<number | null>(null);
  const hpRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const markStarted = () => {
    if (startedAt.current === null) startedAt.current = Date.now();
  };

  const clearError = (key: keyof FieldErrors) => {
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
    if (formError) setFormError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setFormError("");
    setNotice("");

    const attending = rsvp && choice ? choice : "unspecified";
    const payload = {
      slug: invitation.slug,
      name,
      attending,
      guest_count: attending === "yes" ? guests : 0,
      message,
      hp: hpRef.current?.value ?? "",
      elapsed_ms: startedAt.current === null ? 0 : Date.now() - startedAt.current,
    };

    const parsed = wishSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const fields = zodErrorToFields(parsed.error);
      const next: FieldErrors = {
        name: fields.name,
        attending: fields.attending,
        guest_count: fields.guest_count,
        message: fields.message,
      };
      setErrors(next);
      // A missing slug is expected in the studio preview; anything else is a form-level problem.
      const other = Object.entries(fields).find(
        ([key]) => !["name", "attending", "guest_count", "message", "slug"].includes(key),
      );
      if (other) setFormError(other[1]);
      else if (fields.slug && mode === "live") setFormError(fields.slug);
      if (next.name) nameRef.current?.focus();
      if (Object.values(next).some(Boolean) || other || (fields.slug && mode === "live")) return;
    }
    setErrors({});

    if (mode === "preview") {
      setNotice(MESSAGES.preview);
      return;
    }

    setSending(true);
    const result = await apiFetch<{ wish: unknown }>("/api/wishes", { json: payload });
    setSending(false);

    if (result.ok) {
      const wish = normalizeWish(result.data.wish);
      if (wish) onSubmitted?.(wish);
      setSent(attending === "unspecified" ? "wish" : attending);
      setMessage("");
      setChoice(null);
      setGuests(1);
      startedAt.current = null;
      return;
    }

    switch (result.error.code) {
      case "duplicate":
        setFormError(MESSAGES.duplicate);
        break;
      case "rate_limited":
        setFormError(MESSAGES.rateLimited);
        break;
      case "validation_failed": {
        const fields = result.error.fields ?? {};
        const next: FieldErrors = {
          name: fields.name,
          attending: fields.attending,
          guest_count: fields.guest_count,
          message: fields.message,
        };
        setErrors(next);
        if (!Object.values(next).some(Boolean)) setFormError(getErrorMessage(result));
        break;
      }
      default:
        setFormError(getErrorMessage(result));
    }
  };

  const resetForAnother = () => {
    setSent(null);
    setNotice("");
    // Focus returns to the form once it is back on screen.
    requestAnimationFrame(() => nameRef.current?.focus());
  };

  const thanksLine: Record<SentKind, string> = {
    yes: "আপনার উপস্থিতির অপেক্ষায় রইলাম — দেখা হবে শুভক্ষণে।",
    no: "আপনার অভাব অনুভব করব। দূর থেকেও ভালোবাসা আর শুভকামনায় পাশে থাকবেন।",
    wish: "আপনার ভালোবাসাটুকু যত্ন করে রাখা হলো।",
  };

  const frame =
    "relative rounded-[1.75rem] border border-inv-line bg-inv-surface px-5 py-6 shadow-[0_24px_48px_-36px_color-mix(in_oklab,var(--inv-primary-deep)_50%,transparent)] sm:px-8 sm:py-8";

  return (
    <div className={cn(frame, className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded-[1.45rem] border border-inv-line/50"
      />
      {/* Announces the result whichever view is on screen. */}
      <p aria-live="polite" className="sr-only">
        {sent ? MESSAGES.thanks : ""}
      </p>

      {sent ? (
        <motion.div
          ref={focusOnMount}
          tabIndex={-1}
          className="relative flex flex-col items-center py-6 text-center outline-none"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_LUXE }}
        >
          <span className="grid size-16 place-items-center rounded-full bg-inv-primary text-inv-on-primary shadow-[0_0_0_6px_var(--inv-surface),0_0_0_7px_var(--inv-line)]">
            <Check aria-hidden="true" className="size-7" strokeWidth={2.25} />
          </span>
          <p className="mt-5 font-serif text-xl leading-[1.6] font-semibold text-inv-ink">
            {MESSAGES.thanks}
          </p>
          <p className="mt-2 max-w-sm text-base leading-[1.8] text-inv-muted">{thanksLine[sent]}</p>
          <Button tone="inv" variant="ghost" size="sm" className="mt-5" onClick={resetForAnother}>
            আরেকটি শুভেচ্ছা লিখুন
          </Button>
        </motion.div>
      ) : (
        <form
          noValidate
          aria-labelledby={`${formId}-title`}
          onSubmit={handleSubmit}
          onFocusCapture={markStarted}
          onInputCapture={markStarted}
          onPointerDownCapture={markStarted}
          className="relative flex flex-col gap-5"
        >
          <p id={`${formId}-title`} className="sr-only">
            {rsvp ? "শুভেচ্ছা ও উপস্থিতি জানানোর ফর্ম" : "শুভেচ্ছা জানানোর ফর্ম"}
          </p>

          <Field label="আপনার নাম" required error={errors.name} tone="inv">
            <Input
              ref={nameRef}
              name="name"
              autoComplete="name"
              maxLength={LIMITS.wishName}
              placeholder="আপনার নামটি লিখুন"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError("name");
              }}
            />
          </Field>

          {rsvp ? (
            <fieldset className="min-w-0">
              <legend className="mb-2 text-[15px] leading-[1.6] font-semibold text-inv-ink">
                আপনি কি আসছেন?
              </legend>
              <div className="grid grid-cols-2 gap-2.5">
                <ChoiceTile
                  name={`${formId}-attending`}
                  checked={choice === "yes"}
                  onSelect={() => {
                    setChoice("yes");
                    clearError("attending");
                  }}
                  icon={<HeartHandshake aria-hidden="true" className="size-5" />}
                  label="উপস্থিত থাকব"
                />
                <ChoiceTile
                  name={`${formId}-attending`}
                  checked={choice === "no"}
                  onSelect={() => {
                    setChoice("no");
                    clearError("attending");
                  }}
                  icon={<Feather aria-hidden="true" className="size-5" />}
                  label="থাকতে পারব না"
                />
              </div>
              {errors.attending ? (
                <p className={cn("mt-1.5 text-[15px] leading-[1.65] font-medium", toneText.danger.inv)}>
                  {errors.attending}
                </p>
              ) : null}
            </fieldset>
          ) : null}

          {rsvp && choice === "yes" ? (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_LUXE }}
            >
              <Field
                label="কতজন আসছেন"
                hint="আপনাকে সহ মোট অতিথির সংখ্যা"
                error={errors.guest_count}
                tone="inv"
              >
                <NumberStepper
                  value={guests}
                  onChange={(value) => {
                    setGuests(value);
                    clearError("guest_count");
                  }}
                  min={1}
                  max={LIMITS.guestCountMax}
                  bn
                  unit="জন"
                  decrementLabel="একজন কমান"
                  incrementLabel="একজন বাড়ান"
                />
              </Field>
            </motion.div>
          ) : null}

          <Field
            label="শুভেচ্ছা বার্তা"
            optionalText={rsvp ? "ঐচ্ছিক" : undefined}
            error={errors.message}
            tone="inv"
          >
            <Textarea
              name="message"
              lang="bn"
              rows={4}
              maxLength={LIMITS.wishMessage}
              showCount
              autoGrow
              placeholder={placeholderFor(invitation)}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                clearError("message");
              }}
            />
          </Field>

          {/* Spam trap: invisible to people, irresistible to bots. */}
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 size-px overflow-hidden">
            <label>
              Website
              <input ref={hpRef} type="text" name="hp" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>

          <div aria-live="polite" className="empty:hidden">
            {formError ? (
              <p
                className={cn(
                  "rounded-2xl border border-current/25 bg-current/[0.06] px-4 py-3 text-[15px] leading-[1.75]",
                  toneText.danger.inv,
                )}
              >
                {formError}
              </p>
            ) : notice ? (
              <p className="flex gap-2.5 rounded-2xl bg-inv-accent-soft/25 px-4 py-3 text-[15px] leading-[1.75] text-inv-ink">
                <Info aria-hidden="true" className="mt-1 size-4 shrink-0 text-inv-accent" />
                {notice}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            tone="inv"
            size="lg"
            fullWidth
            loading={sending}
            loadingText="পাঠানো হচ্ছে…"
            leftIcon={<Send />}
          >
            {rsvp ? "পাঠিয়ে দিন" : "শুভেচ্ছা পাঠান"}
          </Button>
        </form>
      )}
    </div>
  );
}

interface ChoiceTileProps {
  name: string;
  checked: boolean;
  onSelect: () => void;
  icon: ReactNode;
  label: string;
}

function ChoiceTile({ name, checked, onSelect, icon, label }: ChoiceTileProps) {
  return (
    <label
      className={cn(
        "relative flex min-h-[4.75rem] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-3 text-center transition-[background-color,border-color,box-shadow] duration-200 ease-luxe",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-inv-accent",
        checked
          ? "border-inv-primary bg-inv-primary text-inv-on-primary shadow-[0_10px_24px_-16px_color-mix(in_oklab,var(--inv-primary-deep)_50%,transparent)]"
          : "border-inv-line bg-inv-base/60 text-inv-ink hover:border-inv-accent",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <span className={cn(checked ? "text-inv-on-primary" : "text-inv-accent")}>{icon}</span>
      <span className="text-base leading-[1.6] font-semibold">{label}</span>
    </label>
  );
}
