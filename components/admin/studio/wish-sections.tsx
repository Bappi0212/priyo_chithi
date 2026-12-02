"use client";

import { Field, Input, NumberStepper, Textarea } from "@/components/ui";
import { formatBnDateLong } from "@/lib/bn";
import { LIMITS } from "@/lib/constants";
import type { BirthdayWishContent } from "@/lib/types";

type WishUpdate = (update: (wish: BirthdayWishContent) => BirthdayWishContent) => void;

interface WishFieldsProps {
  wish: BirthdayWishContent;
  onChange: WishUpdate;
  errors: Record<string, string>;
}

const PATH = "content.wish";

export function RecipientFields({ wish, onChange, errors }: WishFieldsProps) {
  const patch = (next: Partial<BirthdayWishContent>) => onChange((current) => ({ ...current, ...next }));
  const birthday = formatBnDateLong(wish.birthday_date);

  return (
    <div className="grid gap-5 @md:grid-cols-2">
      <Field label="Recipient in Bengali · নাম" error={errors[`${PATH}.recipient_name_bn`]}>
        <Input
          lang="bn"
          value={wish.recipient_name_bn}
          maxLength={LIMITS.name}
          placeholder="তানিয়া"
          onChange={(event) => patch({ recipient_name_bn: event.target.value })}
        />
      </Field>
      <Field
        label="Recipient in English"
        optionalText="for the link"
        error={errors[`${PATH}.recipient_name_en`]}
      >
        <Input
          lang="en"
          value={wish.recipient_name_en}
          maxLength={LIMITS.name}
          placeholder="Tania"
          autoCapitalize="words"
          onChange={(event) => patch({ recipient_name_en: event.target.value })}
        />
      </Field>
      <Field
        label="From · প্রেরক"
        hint="Signs the letter: ভালোবাসাসহ — …"
        error={errors[`${PATH}.sender_name`]}
      >
        <Input
          lang="bn"
          value={wish.sender_name}
          maxLength={LIMITS.name}
          placeholder="রাফি"
          onChange={(event) => patch({ sender_name: event.target.value })}
        />
      </Field>
      <Field
        label="Birthday · জন্মদিন"
        optionalText="optional"
        hint={birthday || "Shown under the name."}
        error={errors[`${PATH}.birthday_date`]}
      >
        <Input
          type="date"
          value={wish.birthday_date}
          onChange={(event) => patch({ birthday_date: event.target.value })}
        />
      </Field>
      <Field
        label="Tagline"
        optionalText="optional"
        className="@md:col-span-2"
        hint="A line under the name."
        error={errors[`${PATH}.relation_line`]}
      >
        <Input
          lang="bn"
          value={wish.relation_line}
          maxLength={LIMITS.shortText}
          placeholder="আমার সবচেয়ে প্রিয় মানুষ"
          onChange={(event) => patch({ relation_line: event.target.value })}
        />
      </Field>
    </div>
  );
}

export function LetterFields({ wish, onChange, errors }: WishFieldsProps) {
  const patch = (next: Partial<BirthdayWishContent>) => onChange((current) => ({ ...current, ...next }));

  return (
    <div className="space-y-5">
      <Field label="Salutation · সম্বোধন" error={errors[`${PATH}.letter_title`]}>
        <Input
          lang="bn"
          value={wish.letter_title}
          maxLength={LIMITS.title}
          placeholder="প্রিয় তানিয়া,"
          onChange={(event) => patch({ letter_title: event.target.value })}
        />
      </Field>
      <Field
        label="The letter · চিঠি"
        hint="Leave an empty line between paragraphs."
        error={errors[`${PATH}.letter_body`]}
      >
        <Textarea
          lang="bn"
          rows={10}
          autoGrow
          showCount
          maxLength={LIMITS.letter}
          value={wish.letter_body}
          placeholder="আজ তোমার জন্মদিন…"
          onChange={(event) => patch({ letter_body: event.target.value })}
          className="font-serif leading-[1.9]"
        />
      </Field>
      <Field
        label="Surprise note · সারপ্রাইজ"
        optionalText="optional"
        hint="Revealed after every candle is blown out."
        error={errors[`${PATH}.surprise_note`]}
      >
        <Textarea
          lang="bn"
          rows={3}
          autoGrow
          showCount
          maxLength={LIMITS.surpriseNote}
          value={wish.surprise_note}
          placeholder="তুমি আমার জীবনের সবচেয়ে সুন্দর উপহার।"
          onChange={(event) => patch({ surprise_note: event.target.value })}
        />
      </Field>
      <Field label="Candles on the cake · মোমবাতি" error={errors[`${PATH}.candle_count`]}>
        {(control) => (
          <NumberStepper
            id={control.id}
            aria-describedby={control["aria-describedby"]}
            value={wish.candle_count}
            min={LIMITS.candlesMin}
            max={LIMITS.candlesMax}
            bn
            unit="টি"
            onChange={(value) => patch({ candle_count: value })}
            decrementLabel="One candle fewer"
            incrementLabel="One candle more"
          />
        )}
      </Field>
    </div>
  );
}
