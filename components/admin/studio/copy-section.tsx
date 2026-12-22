"use client";

import { WandSparkles } from "lucide-react";
import { useState } from "react";
import { Button, Dialog, Field, ImageUploader, Input, Textarea, useToast } from "@/components/ui";
import { LIMITS } from "@/lib/constants";
import { getMetaTitle } from "@/lib/invitation";
import type { InvitationContent, InvitationType } from "@/lib/types";
import type { ContentUpdater } from "./model";
import { applySampleFields, getSampleFields } from "./samples";

const COVER_COPY: Record<
  InvitationType,
  { label: string; hint: string; aspect: "portrait" | "square" }
> = {
  wedding: {
    label: "Couple photo · ছবি",
    hint: "Shown in the hero and on the WhatsApp share card. A portrait photo works best.",
    aspect: "portrait",
  },
  birthday_invite: {
    label: "Birthday portrait · ছবি",
    hint: "Shown in the hero and on the WhatsApp share card.",
    aspect: "portrait",
  },
  birthday_wish: {
    label: "Their photo · ছবি",
    hint: "Pinned like a polaroid at the top of the letter and used on the share card.",
    aspect: "square",
  },
};

const MESSAGE_COPY: Record<InvitationType, { label: string; placeholder: string }> = {
  wedding: {
    label: "Invitation message · নিমন্ত্রণ বার্তা",
    placeholder: "মহান আল্লাহর অশেষ রহমতে…",
  },
  birthday_invite: {
    label: "Invitation message · নিমন্ত্রণ বার্তা",
    placeholder: "আমাদের আদরের সোনামণির জীবনে আরও একটি বছর…",
  },
  birthday_wish: {
    label: "Greeting · শুভেচ্ছা বার্তা",
    placeholder: "আজকের দিনটা শুধুই তোমার…",
  },
};

export interface CopyFieldsProps {
  type: InvitationType;
  content: InvitationContent;
  onChange: ContentUpdater;
  errors: Record<string, string>;
}

/** Cover photo, the main message and the hosts line, plus the sample-copy starter. */
export function CopyFields({ type, content, onChange, errors }: CopyFieldsProps) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const cover = COVER_COPY[type];
  const message = MESSAGE_COPY[type];
  const samples = getSampleFields(type, content);
  const generatedTitle = getMetaTitle({ type, title: "", content: { ...content, meta_title: "" } });
  const filled = samples.filter((field) => field.read(content).trim() !== "");

  const apply = (replace: boolean) => {
    onChange((current) => applySampleFields(current, getSampleFields(type, current), replace));
    setConfirming(false);
    toast.success(
      "নমুনা লেখা বসানো হয়েছে",
      replace ? "Sample copy is in place — edit it freely." : "Empty fields now have sample copy.",
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-gold-500/35 bg-gold-50/70 p-4 @md:flex-row @md:items-center @md:justify-between">
        <p className="text-[15px] leading-[1.7] text-ink-700">
          Not sure where to start? Fill in warm sample copy and adjust it to the client.
        </p>
        <Button
          variant="gold"
          size="sm"
          leftIcon={<WandSparkles />}
          className="shrink-0"
          onClick={() => (filled.length > 0 ? setConfirming(true) : apply(false))}
        >
          নমুনা লেখা বসান
        </Button>
      </div>

      <ImageUploader
        value={content.cover}
        onChange={(next) => onChange((current) => ({ ...current, cover: next }))}
        label={cover.label}
        hint={cover.hint}
        aspect={cover.aspect}
        error={errors["content.cover"] ?? errors["content.cover.url"]}
        alt="Cover photo"
      />

      <Field label={message.label} error={errors["content.message"]} hint="Leave an empty line between paragraphs.">
        <Textarea
          lang="bn"
          rows={5}
          autoGrow
          showCount
          maxLength={LIMITS.message}
          value={content.message}
          placeholder={message.placeholder}
          onChange={(event) => onChange((current) => ({ ...current, message: event.target.value }))}
          className="font-serif leading-[1.9]"
        />
      </Field>

      {type !== "birthday_wish" ? (
        <Field
          label="Hosts line · নিবেদনে"
          optionalText="optional"
          error={errors["content.hosts_line"]}
          hint={type === "wedding" ? "e.g. নিবেদনে — উভয় পরিবার" : "e.g. আমন্ত্রণে — আরিয়ানের বাবা ও মা"}
        >
          <Input
            lang="bn"
            value={content.hosts_line}
            maxLength={LIMITS.shortText}
            onChange={(event) => onChange((current) => ({ ...current, hosts_line: event.target.value }))}
          />
        </Field>
      ) : null}

      <Field
        label="Share title · শেয়ার শিরোনাম"
        error={errors["content.meta_title"]}
        hint="Optional: shown in the browser tab and in WhatsApp/Facebook link previews"
      >
        <Input
          lang="bn"
          value={content.meta_title}
          maxLength={LIMITS.title}
          placeholder={generatedTitle}
          onChange={(event) => onChange((current) => ({ ...current, meta_title: event.target.value }))}
        />
      </Field>

      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        role="alertdialog"
        size="md"
        title="Some fields already have text"
        description={`${filled.map((field) => field.label).join(", ")} ${
          filled.length === 1 ? "is" : "are"
        } already written. Fill only the empty fields, or replace everything with the sample?`}
        footer={
          <div className="flex flex-col-reverse gap-2 @md:flex-row @md:justify-end">
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={() => apply(false)}>
              Fill empty only
            </Button>
            <Button variant="danger" onClick={() => apply(true)}>
              Replace all
            </Button>
          </div>
        }
      />
    </div>
  );
}
