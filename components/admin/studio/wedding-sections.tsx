"use client";

import { Plus } from "lucide-react";
import { Button, Field, ImageUploader, Input, Textarea } from "@/components/ui";
import { toBnDigits } from "@/lib/bn";
import { LIMITS } from "@/lib/constants";
import { createEmptyStoryMoment } from "@/lib/invitation";
import type { PersonProfile, StoryMoment, WeddingContent } from "@/lib/types";
import { createId } from "@/lib/utils";
import { ListControls, moveItem } from "./list-controls";
import { TraditionPicker } from "./pickers";
import { GroupLabel } from "./studio-section";

type WeddingUpdate = (update: (wedding: WeddingContent) => WeddingContent) => void;

interface WeddingFieldsProps {
  wedding: WeddingContent;
  onChange: WeddingUpdate;
  errors: Record<string, string>;
}

/* ------------------------------------------------------------------ *
 * Couple
 * ------------------------------------------------------------------ */

const PEOPLE = [
  { key: "groom", label: "Groom", bn: "বর", namePlaceholder: "রনি আহমেদ", enPlaceholder: "Rony Ahmed" },
  { key: "bride", label: "Bride", bn: "কনে", namePlaceholder: "সাদিয়া ইসলাম", enPlaceholder: "Sadia Islam" },
] as const;

function PersonFields({
  person,
  who,
  bn,
  namePlaceholder,
  enPlaceholder,
  path,
  onChange,
  errors,
}: {
  person: PersonProfile;
  who: string;
  bn: string;
  namePlaceholder: string;
  enPlaceholder: string;
  path: string;
  onChange: (patch: Partial<PersonProfile>) => void;
  errors: Record<string, string>;
}) {
  return (
    <div>
      <GroupLabel hint={bn}>{who}</GroupLabel>
      <div className="grid gap-5 @xl:grid-cols-[11rem_minmax(0,1fr)]">
        <ImageUploader
          value={person.photo}
          onChange={(photo) => onChange({ photo })}
          aspect="portrait"
          label="Portrait"
          hint="Optional"
          error={errors[`${path}.photo`] ?? errors[`${path}.photo.url`]}
          alt={`${who} portrait`}
          className="max-w-44"
        />
        <div className="grid min-w-0 gap-4 @2xl:grid-cols-2">
          <Field label="Name in Bengali" error={errors[`${path}.name_bn`]}>
            <Input
              lang="bn"
              value={person.name_bn}
              maxLength={LIMITS.name}
              placeholder={namePlaceholder}
              onChange={(event) => onChange({ name_bn: event.target.value })}
            />
          </Field>
          <Field label="Name in English" optionalText="for the link" error={errors[`${path}.name_en`]}>
            <Input
              lang="en"
              value={person.name_en}
              maxLength={LIMITS.name}
              placeholder={enPlaceholder}
              autoCapitalize="words"
              onChange={(event) => onChange({ name_en: event.target.value })}
            />
          </Field>
          <Field label="Father · পিতা" optionalText="optional" error={errors[`${path}.father`]}>
            <Input
              lang="bn"
              value={person.father}
              maxLength={LIMITS.shortText}
              placeholder="জনাব আব্দুর রহমান"
              onChange={(event) => onChange({ father: event.target.value })}
            />
          </Field>
          <Field label="Mother · মাতা" optionalText="optional" error={errors[`${path}.mother`]}>
            <Input
              lang="bn"
              value={person.mother}
              maxLength={LIMITS.shortText}
              placeholder="মিসেস নাসরিন রহমান"
              onChange={(event) => onChange({ mother: event.target.value })}
            />
          </Field>
          <Field
            label="About line"
            optionalText="optional"
            className="@2xl:col-span-2"
            error={errors[`${path}.about`]}
          >
            <Input
              lang="bn"
              value={person.about}
              maxLength={LIMITS.shortText}
              placeholder={who === "Groom" ? "জ্যেষ্ঠ পুত্র" : "একমাত্র কন্যা"}
              onChange={(event) => onChange({ about: event.target.value })}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}

export function CoupleFields({ wedding, onChange, errors }: WeddingFieldsProps) {
  return (
    <div className="space-y-8">
      <div>
        <GroupLabel hint="শুরুর আশীর্বাণী">Opening blessing</GroupLabel>
        <TraditionPicker
          value={wedding.tradition}
          onChange={(tradition) => onChange((current) => ({ ...current, tradition }))}
        />
      </div>
      {PEOPLE.map((person) => (
        <PersonFields
          key={person.key}
          person={wedding[person.key]}
          who={person.label}
          bn={person.bn}
          namePlaceholder={person.namePlaceholder}
          enPlaceholder={person.enPlaceholder}
          path={`content.wedding.${person.key}`}
          errors={errors}
          onChange={(patch) =>
            onChange((current) => ({
              ...current,
              [person.key]: { ...current[person.key], ...patch },
            }))
          }
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Story
 * ------------------------------------------------------------------ */

export function StoryFields({ wedding, onChange, errors }: WeddingFieldsProps) {
  const { story } = wedding;
  const full = story.length >= LIMITS.story;

  const setStory = (update: (items: StoryMoment[]) => StoryMoment[]) =>
    onChange((current) => ({ ...current, story: update(current.story) }));
  const patchMoment = (id: string, patch: Partial<StoryMoment>) =>
    setStory((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  return (
    <div className="space-y-6">
      <Field
        label="Section heading"
        optionalText="optional"
        hint="Shown above the timeline, e.g. আমাদের গল্প"
        error={errors["content.wedding.story_title"]}
      >
        <Input
          lang="bn"
          value={wedding.story_title}
          maxLength={LIMITS.title}
          placeholder="আমাদের গল্প"
          onChange={(event) => onChange((current) => ({ ...current, story_title: event.target.value }))}
        />
      </Field>

      {story.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gold-500/50 bg-ivory-50 px-4 py-5 text-center text-[15px] leading-[1.7] text-ink-600">
          No chapters yet. Add how they met, the proposal, the engagement — two or three short
          moments read beautifully.
        </p>
      ) : (
        <ol className="space-y-4">
          {story.map((moment, index) => {
            const path = `content.wedding.story.${index}`;
            return (
              <li
                key={moment.id}
                data-item-id={moment.id}
                className="rounded-xl border border-gold-500/30 bg-ivory-50/60 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-serif text-base leading-[1.6] font-semibold text-maroon-900">
                    অধ্যায় {toBnDigits(index + 1)}
                  </span>
                  <ListControls
                    itemId={moment.id}
                    index={index}
                    count={story.length}
                    noun="chapter"
                    onMove={(from, to) => setStory((items) => moveItem(items, from, to))}
                    onRemove={(at) => setStory((items) => items.filter((_, i) => i !== at))}
                  />
                </div>
                <div className="grid gap-4 @md:grid-cols-2">
                  <Field label="Title" error={errors[`${path}.title`]}>
                    <Input
                      lang="bn"
                      value={moment.title}
                      maxLength={LIMITS.title}
                      placeholder="প্রথম দেখা"
                      onChange={(event) => patchMoment(moment.id, { title: event.target.value })}
                    />
                  </Field>
                  <Field label="When" optionalText="free text" error={errors[`${path}.date_label`]}>
                    <Input
                      lang="bn"
                      value={moment.date_label}
                      maxLength={LIMITS.shortText}
                      placeholder="বসন্ত ২০২২"
                      onChange={(event) => patchMoment(moment.id, { date_label: event.target.value })}
                    />
                  </Field>
                  <Field label="Story" className="@md:col-span-2" error={errors[`${path}.text`]}>
                    <Textarea
                      lang="bn"
                      rows={3}
                      autoGrow
                      maxLength={LIMITS.message}
                      value={moment.text}
                      placeholder="এক বৃষ্টিভেজা বিকেলে বইমেলায় প্রথম দেখা…"
                      onChange={(event) => patchMoment(moment.id, { text: event.target.value })}
                    />
                  </Field>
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
          const moment = createEmptyStoryMoment(createId("story"));
          setStory((items) => [...items, moment]);
        }}
      >
        Add chapter · অধ্যায় যোগ করুন
      </Button>
      {full ? (
        <p className="text-[15px] leading-[1.6] text-ink-500">
          Up to {LIMITS.story} chapters.
        </p>
      ) : null}
    </div>
  );
}
