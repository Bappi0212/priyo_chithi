"use client";

import {
  Cake,
  Camera,
  Check,
  Gamepad2,
  Gift,
  HeartHandshake,
  Mail,
  Music,
  PartyPopper,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { handleRovingKeyDown } from "@/components/ui/roving";
import { BLESSINGS, TYPE_LABELS } from "@/lib/invitation";
import { getThemesForType } from "@/lib/themes";
import {
  HIGHLIGHT_ICONS,
  INVITATION_TYPES,
  TRADITIONS,
  type HighlightIcon,
  type InvitationType,
  type ThemeId,
  type Tradition,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ *
 * Shared radio-card group
 * ------------------------------------------------------------------ */

interface ChoiceGroupProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
  renderOption: (option: T, selected: boolean) => ReactNode;
  optionClassName?: (selected: boolean) => string;
  /** Accessible name of each option. */
  optionLabel: (option: T) => string;
}

/** `role="radiogroup"` of large cards; arrow keys move and select. */
function ChoiceGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
  renderOption,
  optionClassName,
  optionLabel,
}: ChoiceGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) =>
        handleRovingKeyDown(event, '[role="radio"]')
      }
      className={className}
    >
      {options.map((option) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={optionLabel(option)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option)}
            className={cn(
              "relative min-w-0 rounded-2xl border text-start transition-[border-color,background-color,box-shadow] duration-200 ease-luxe focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700",
              selected
                ? "border-maroon-900 bg-maroon-900/[0.04] shadow-[0_0_0_1px_var(--color-maroon-900)]"
                : "border-gold-500/35 bg-white hover:border-gold-500 hover:bg-ivory-50",
              optionClassName?.(selected),
            )}
          >
            {renderOption(option, selected)}
            {selected ? (
              <span
                aria-hidden="true"
                className="absolute end-2.5 top-2.5 flex size-6 items-center justify-center rounded-full bg-maroon-900 text-ivory-50"
              >
                <Check className="size-3.5" strokeWidth={3} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Event type
 * ------------------------------------------------------------------ */

const TYPE_ICONS: Record<InvitationType, LucideIcon> = {
  wedding: HeartHandshake,
  birthday_invite: PartyPopper,
  birthday_wish: Mail,
};

export function TypeSwitcher({
  value,
  onChange,
}: {
  value: InvitationType;
  onChange: (type: InvitationType) => void;
}) {
  return (
    <ChoiceGroup
      label="Event type"
      options={INVITATION_TYPES}
      value={value}
      onChange={onChange}
      optionLabel={(type) => `${TYPE_LABELS[type].en} (${TYPE_LABELS[type].bn})`}
      className="grid grid-cols-3 gap-2 @md:gap-3"
      renderOption={(type, selected) => {
        const Icon = TYPE_ICONS[type];
        return (
          <span className="flex min-h-28 flex-col items-center justify-center gap-2 px-2 py-4 text-center @md:min-h-32 @md:px-4">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-11 items-center justify-center rounded-full border transition-colors duration-200",
                selected
                  ? "border-maroon-900 bg-maroon-900 text-gold-300"
                  : "border-gold-500/45 bg-ivory-50 text-gold-700",
              )}
            >
              <Icon className="size-5" />
            </span>
            <span className="text-[15px] leading-[1.4] font-semibold text-ink-900 @md:text-base">
              {TYPE_LABELS[type].en}
            </span>
            <span className="text-[15px] leading-[1.6] text-ink-500">{TYPE_LABELS[type].bn}</span>
          </span>
        );
      }}
    />
  );
}

/* ------------------------------------------------------------------ *
 * Theme
 * ------------------------------------------------------------------ */

export function ThemePicker({
  type,
  value,
  onChange,
}: {
  type: InvitationType;
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
}) {
  const themes = getThemesForType(type);
  const byId = new Map(themes.map((theme) => [theme.id, theme]));
  return (
    <ChoiceGroup
      label="Visual theme"
      options={themes.map((theme) => theme.id)}
      value={value}
      onChange={onChange}
      optionLabel={(id) => `${byId.get(id)?.name_en ?? id} theme`}
      className="grid grid-cols-1 gap-3 @md:grid-cols-2"
      renderOption={(id) => {
        const theme = byId.get(id);
        if (!theme) return null;
        const [primary, deep, accent] = theme.swatches;
        return (
          <span className="block p-2.5">
            <span
              aria-hidden="true"
              className="relative flex h-24 overflow-hidden rounded-xl"
              style={{ backgroundColor: theme.vars["--inv-base"] }}
            >
              <span className="w-[38%]" style={{ backgroundColor: primary }} />
              <span className="w-[18%]" style={{ backgroundColor: deep }} />
              <span className="w-[10%]" style={{ backgroundColor: accent }} />
              <span className="flex flex-1 items-center justify-center">
                <span
                  className="font-serif text-2xl leading-[1.5] font-semibold"
                  style={{ color: theme.vars["--inv-primary"] }}
                >
                  অ
                </span>
              </span>
              <span
                className="absolute inset-x-3 bottom-2.5 h-px"
                style={{ backgroundColor: theme.vars["--inv-accent"], opacity: 0.7 }}
              />
            </span>
            <span className="block px-1.5 pt-3 pb-1">
              <span className="flex flex-wrap items-baseline gap-x-2 pe-7">
                <span className="text-base leading-[1.5] font-semibold text-ink-900">
                  {theme.name_en}
                </span>
                <span className="font-serif text-[15px] leading-[1.6] text-gold-700">
                  {theme.name_bn}
                </span>
              </span>
              <span className="mt-1 block text-[15px] leading-[1.65] text-ink-600">
                {theme.description_bn}
              </span>
            </span>
          </span>
        );
      }}
    />
  );
}

/* ------------------------------------------------------------------ *
 * Wedding blessing
 * ------------------------------------------------------------------ */

export function TraditionPicker({
  value,
  onChange,
}: {
  value: Tradition;
  onChange: (tradition: Tradition) => void;
}) {
  return (
    <ChoiceGroup
      label="Opening blessing"
      options={TRADITIONS}
      value={value}
      onChange={onChange}
      optionLabel={(tradition) => `${BLESSINGS[tradition].label_en}: ${BLESSINGS[tradition].text}`}
      className="grid grid-cols-1 gap-2.5 @2xl:grid-cols-3"
      renderOption={(tradition) => (
        <span className="block px-4 py-3.5 pe-10">
          <span className="block text-[15px] leading-[1.5] font-semibold text-ink-700">
            {BLESSINGS[tradition].label_en}
            <span className="ms-1.5 font-normal text-ink-500">· {BLESSINGS[tradition].label_bn}</span>
          </span>
          <span className="mt-1 block font-serif text-base leading-[1.7] text-maroon-900">
            {BLESSINGS[tradition].text}
          </span>
        </span>
      )}
    />
  );
}

/* ------------------------------------------------------------------ *
 * Party highlight icon
 * ------------------------------------------------------------------ */

export const HIGHLIGHT_ICON_META: Record<HighlightIcon, { icon: LucideIcon; label: string }> = {
  cake: { icon: Cake, label: "Cake" },
  gift: { icon: Gift, label: "Gifts" },
  music: { icon: Music, label: "Music" },
  games: { icon: Gamepad2, label: "Games" },
  food: { icon: UtensilsCrossed, label: "Food" },
  camera: { icon: Camera, label: "Photos" },
  balloon: { icon: PartyPopper, label: "Balloons" },
  sparkles: { icon: Sparkles, label: "Sparkles" },
};

export function HighlightIconPicker({
  value,
  onChange,
  label,
}: {
  value: HighlightIcon;
  onChange: (icon: HighlightIcon) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(event) => handleRovingKeyDown(event, '[role="radio"]')}
      className="flex flex-wrap gap-1.5"
    >
      {HIGHLIGHT_ICONS.map((icon) => {
        const selected = icon === value;
        const Icon = HIGHLIGHT_ICON_META[icon].icon;
        return (
          <button
            key={icon}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={HIGHLIGHT_ICON_META[icon].label}
            title={HIGHLIGHT_ICON_META[icon].label}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(icon)}
            className={cn(
              "flex size-11 items-center justify-center rounded-xl border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700",
              selected
                ? "border-maroon-900 bg-maroon-900 text-gold-300"
                : "border-gold-500/35 bg-white text-ink-600 hover:border-gold-500 hover:text-maroon-900",
            )}
          >
            <Icon aria-hidden="true" className="size-5" />
          </button>
        );
      })}
    </div>
  );
}
