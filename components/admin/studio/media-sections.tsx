"use client";

import { Music, Phone } from "lucide-react";
import { Field, GalleryUploader, Input, Switch } from "@/components/ui";
import { LIMITS } from "@/lib/constants";
import { hasEvents } from "@/lib/invitation";
import type { InvitationContent, InvitationType } from "@/lib/types";
import { formatPhoneDisplay, normalizePhone } from "@/lib/utils";
import type { ContentUpdater } from "./model";

interface SectionProps {
  type: InvitationType;
  content: InvitationContent;
  onChange: ContentUpdater;
  errors: Record<string, string>;
}

const GALLERY_PLACEHOLDER: Record<InvitationType, string> = {
  wedding: "স্মৃতির অ্যালবাম",
  birthday_invite: "আনন্দের মুহূর্তগুলো",
  birthday_wish: "আমাদের স্মৃতিগুলো",
};

export function GalleryFields({ type, content, onChange, errors }: SectionProps) {
  const galleryError = Object.entries(errors).find(([key]) => key.startsWith("content.gallery."))?.[1];
  return (
    <div className="space-y-6">
      <Field
        label="Gallery heading"
        optionalText="optional"
        hint={`Empty → “${GALLERY_PLACEHOLDER[type]}”`}
        error={errors["content.gallery_title"]}
      >
        <Input
          lang="bn"
          value={content.gallery_title}
          maxLength={LIMITS.title}
          placeholder={GALLERY_PLACEHOLDER[type]}
          onChange={(event) => onChange((current) => ({ ...current, gallery_title: event.target.value }))}
        />
      </Field>
      <div>
        <GalleryUploader
          value={content.gallery}
          onChange={(gallery) => onChange((current) => ({ ...current, gallery }))}
          max={LIMITS.gallery}
          captions
          label="Photos · ছবি"
          hint={
            type === "birthday_wish"
              ? "Shown as polaroids with your captions. Photos are compressed before upload."
              : "Photos are compressed on this device before upload. Captions are optional."
          }
        />
        {errors["content.gallery"] || galleryError ? (
          <p role="alert" className="mt-2 text-[15px] leading-[1.65] font-medium text-red-700">
            {errors["content.gallery"] ?? galleryError}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function GuestFields({ type, content, onChange, errors }: SectionProps) {
  const withEvents = hasEvents(type);
  const phoneDigits = normalizePhone(content.contact_phone);
  const set = (patch: Partial<InvitationContent>) => onChange((current) => ({ ...current, ...patch }));

  return (
    <div className="space-y-6">
      <div className="divide-y divide-gold-500/20 rounded-xl border border-gold-500/25 bg-ivory-50 px-4">
        {withEvents ? (
          <Switch
            checked={content.rsvp_enabled}
            onCheckedChange={(checked) => set({ rsvp_enabled: checked })}
            label="RSVP · উপস্থিতি"
            description="Guests answer “উপস্থিত থাকব / থাকতে পারব না” with a guest count."
          />
        ) : null}
        <Switch
          checked={content.wishes_enabled}
          onCheckedChange={(checked) => set({ wishes_enabled: checked })}
          label="Wish wall · শুভেচ্ছা"
          description="Guests leave short wishes that appear on the page."
        />
        <Switch
          checked={content.music_enabled}
          onCheckedChange={(checked) => set({ music_enabled: checked })}
          label="Background music · সংগীত"
          description="Starts softly when the envelope is opened. Guests can mute it."
        />
      </div>

      {content.music_enabled ? (
        <Field
          label="Music link"
          optionalText="optional"
          hint="An MP3 link. Empty → a gentle built-in melody."
          error={errors["content.music_url"]}
        >
          <Input
            type="url"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            value={content.music_url}
            maxLength={LIMITS.url}
            leading={<Music />}
            placeholder="https://…/song.mp3"
            onChange={(event) => set({ music_url: event.target.value })}
          />
        </Field>
      ) : null}

      <Field
        label="Contact number · যোগাযোগ"
        optionalText="optional"
        error={errors["content.contact_phone"]}
        hint={
          phoneDigits.length >= 8
            ? `Guests can call ${formatPhoneDisplay(phoneDigits)}.`
            : "Shown with the schedule so guests can call for directions."
        }
      >
        <Input
          type="tel"
          inputMode="tel"
          value={content.contact_phone}
          maxLength={40}
          leading={<Phone />}
          placeholder="01712-345678"
          onChange={(event) => set({ contact_phone: event.target.value })}
        />
      </Field>
    </div>
  );
}
