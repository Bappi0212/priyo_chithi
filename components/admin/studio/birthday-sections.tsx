"use client";

import { Plus } from "lucide-react";
import { Button, Field, Input, NumberStepper, Textarea } from "@/components/ui";
import { toBnDigits } from "@/lib/bn";
import { LIMITS } from "@/lib/constants";
import { createEmptyHighlight, getAgeLabel } from "@/lib/invitation";
import type { BirthdayInviteContent, PartyHighlight } from "@/lib/types";
import { createId } from "@/lib/utils";
import { ListControls, moveItem } from "./list-controls";
import { HighlightIconPicker } from "./pickers";

type BirthdayUpdate = (update: (birthday: BirthdayInviteContent) => BirthdayInviteContent) => void;

interface BirthdayFieldsProps {
  birthday: BirthdayInviteContent;
  onChange: BirthdayUpdate;
  errors: Record<string, string>;
}

const PATH = "content.birthday";

export function HonoreeFields({ birthday, onChange, errors }: BirthdayFieldsProps) {
  const patch = (next: Partial<BirthdayInviteContent>) =>
    onChange((current) => ({ ...current, ...next }));
  const generated = getAgeLabel({ ...birthday, age_label: "" });

  return (
    <div className="grid gap-5 @md:grid-cols-2">
      <Field label="Name in Bengali · নাম" error={errors[`${PATH}.honoree_name_bn`]}>
        <Input
          lang="bn"
          value={birthday.honoree_name_bn}
          maxLength={LIMITS.name}
          placeholder="আরিয়ান"
          onChange={(event) => patch({ honoree_name_bn: event.target.value })}
        />
      </Field>
      <Field
        label="Name in English"
        optionalText="for the link"
        error={errors[`${PATH}.honoree_name_en`]}
      >
        <Input
          lang="en"
          value={birthday.honoree_name_en}
          maxLength={LIMITS.name}
          placeholder="Arian"
          autoCapitalize="words"
          onChange={(event) => patch({ honoree_name_en: event.target.value })}
        />
      </Field>
      <Field
        label="Turning · বয়স"
        error={errors[`${PATH}.age`]}
        hint={
          <>
            Badge: <span className="font-serif font-semibold text-maroon-900">{generated}</span>
            {birthday.age === null ? " — set 0 to hide the number." : null}
          </>
        }
      >
        {(control) => (
          <NumberStepper
            id={control.id}
            aria-describedby={control["aria-describedby"]}
            value={birthday.age ?? 0}
            min={0}
            max={150}
            bn
            onChange={(value) => patch({ age: value > 0 ? value : null })}
            decrementLabel="One year younger"
            incrementLabel="One year older"
          />
        )}
      </Field>
      <Field
        label="Custom badge"
        optionalText="optional"
        error={errors[`${PATH}.age_label`]}
        hint="Replaces the generated badge, e.g. প্রথম জন্মদিন"
      >
        <Input
          lang="bn"
          value={birthday.age_label}
          maxLength={LIMITS.shortText}
          placeholder={generated}
          onChange={(event) => patch({ age_label: event.target.value })}
        />
      </Field>
    </div>
  );
}

export function HighlightsFields({ birthday, onChange, errors }: BirthdayFieldsProps) {
  const { highlights } = birthday;
  const full = highlights.length >= LIMITS.highlights;

  const setHighlights = (update: (items: PartyHighlight[]) => PartyHighlight[]) =>
    onChange((current) => ({ ...current, highlights: update(current.highlights) }));
  const patchItem = (id: string, next: Partial<PartyHighlight>) =>
    setHighlights((items) => items.map((item) => (item.id === id ? { ...item, ...next } : item)));

  return (
    <div className="space-y-5">
      {highlights.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gold-500/50 bg-ivory-50 px-4 py-5 text-center text-[15px] leading-[1.7] text-ink-600">
          No highlights yet. Add the fun bits — cake cutting, magic show, games, dinner.
        </p>
      ) : (
        <ol className="space-y-4">
          {highlights.map((item, index) => {
            const path = `${PATH}.highlights.${index}`;
            return (
              <li
                key={item.id}
                data-item-id={item.id}
                className="rounded-xl border border-gold-500/30 bg-ivory-50/60 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-serif text-base leading-[1.6] font-semibold text-maroon-900">
                    আয়োজন {toBnDigits(index + 1)}
                  </span>
                  <ListControls
                    itemId={item.id}
                    index={index}
                    count={highlights.length}
                    noun="highlight"
                    onMove={(from, to) => setHighlights((items) => moveItem(items, from, to))}
                    onRemove={(at) => setHighlights((items) => items.filter((_, i) => i !== at))}
                  />
                </div>
                <div className="grid gap-4 @md:grid-cols-[10rem_minmax(0,1fr)]">
                  <Field label="Time" optionalText="free text" error={errors[`${path}.time_label`]}>
                    <Input
                      lang="bn"
                      value={item.time_label}
                      maxLength={LIMITS.shortText}
                      placeholder="বিকাল ৫:৩০"
                      onChange={(event) => patchItem(item.id, { time_label: event.target.value })}
                    />
                  </Field>
                  <Field label="Title" error={errors[`${path}.title`]}>
                    <Input
                      lang="bn"
                      value={item.title}
                      maxLength={LIMITS.title}
                      placeholder="কেক কাটা"
                      onChange={(event) => patchItem(item.id, { title: event.target.value })}
                    />
                  </Field>
                  <Field
                    label="Description"
                    optionalText="optional"
                    className="@md:col-span-2"
                    error={errors[`${path}.description`]}
                  >
                    <Textarea
                      lang="bn"
                      rows={2}
                      autoGrow
                      maxLength={LIMITS.address}
                      value={item.description}
                      placeholder="সবাই মিলে গান গেয়ে কেক কাটা হবে"
                      onChange={(event) => patchItem(item.id, { description: event.target.value })}
                    />
                  </Field>
                  <div className="@md:col-span-2">
                    <p className="mb-1.5 text-[15px] leading-[1.6] font-semibold text-ink-700">Icon</p>
                    <HighlightIconPicker
                      label={`Icon for highlight ${index + 1}`}
                      value={item.icon}
                      onChange={(icon) => patchItem(item.id, { icon })}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Button
        variant="secondary"
        size="sm"
        leftIcon={<Plus />}
        disabled={full}
        onClick={() => {
          const item = createEmptyHighlight(createId("hl"));
          setHighlights((items) => [...items, item]);
        }}
      >
        Add highlight · আয়োজন যোগ করুন
      </Button>
      {full ? (
        <p className="text-[15px] leading-[1.6] text-ink-500">Up to {LIMITS.highlights} highlights.</p>
      ) : null}
    </div>
  );
}
