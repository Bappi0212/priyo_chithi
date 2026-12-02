"use client";

import { CalendarPlus, ChevronDown, Clock, MapPin, Plus, Shirt } from "lucide-react";
import { useState } from "react";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { toBnDigits } from "@/lib/bn";
import { LIMITS } from "@/lib/constants";
import { createEmptyEvent, formatEventWhen, getMainEvent } from "@/lib/invitation";
import type { EventItem, InvitationContent, InvitationType } from "@/lib/types";
import { cn, createId } from "@/lib/utils";
import { ListControls, moveItem } from "./list-controls";
import type { ContentUpdater } from "./model";

interface Preset {
  label: string;
  event: Partial<EventItem>;
}

const PRESETS: Record<"wedding" | "birthday_invite", readonly Preset[]> = {
  wedding: [
    { label: "গায়ে হলুদ", event: { title: "গায়ে হলুদ", dress_code: "হলুদ ও সবুজের ছোঁয়া" } },
    { label: "শুভ বিবাহ", event: { title: "শুভ বিবাহ" } },
    { label: "বৌভাত", event: { title: "বৌভাত" } },
  ],
  birthday_invite: [{ label: "জন্মদিনের পার্টি", event: { title: "জন্মদিনের পার্টি" } }],
};

export interface EventsFieldsProps {
  type: InvitationType;
  content: InvitationContent;
  onChange: ContentUpdater;
  errors: Record<string, string>;
}

/** Schedule builder: add (blank or preset), edit, reorder, duplicate, delete, pick the main event. */
export function EventsFields({ type, content, onChange, errors }: EventsFieldsProps) {
  const { events } = content;
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const full = events.length >= LIMITS.events;
  // The admin's pick wins; otherwise show the event the countdown falls back to.
  const mainId =
    events.find((event) => event.is_main)?.id ?? getMainEvent({ type, content })?.id ?? null;
  const presets = type === "wedding" ? PRESETS.wedding : PRESETS.birthday_invite;

  const setEvents = (update: (items: EventItem[]) => EventItem[]) =>
    onChange((current) => ({ ...current, events: update(current.events) }));
  const patchEvent = (id: string, patch: Partial<EventItem>) =>
    setEvents((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const add = (overrides: Partial<EventItem>) => {
    const event = createEmptyEvent(createId("ev"), overrides);
    setEvents((items) => (items.length >= LIMITS.events ? items : [...items, event]));
  };

  const duplicate = (index: number) => {
    const id = createId("ev");
    setEvents((items) => {
      if (items.length >= LIMITS.events) return items;
      const copy = { ...items[index], id, is_main: false };
      return [...items.slice(0, index + 1), copy, ...items.slice(index + 1)];
    });
  };

  const setMain = (id: string) =>
    setEvents((items) => items.map((item) => ({ ...item, is_main: item.id === id })));

  const toggleCollapsed = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[15px] leading-[1.6] font-semibold text-ink-700">
          Quick add · দ্রুত যোগ করুন
        </p>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              variant="secondary"
              size="sm"
              leftIcon={<CalendarPlus />}
              disabled={full}
              onClick={() => add(preset.event)}
            >
              <span lang="bn">{preset.label}</span>
            </Button>
          ))}
          <Button variant="ghost" size="sm" leftIcon={<Plus />} disabled={full} onClick={() => add({})}>
            Blank event
          </Button>
        </div>
        {full ? (
          <p className="mt-2 text-[15px] leading-[1.6] text-ink-500">Up to {LIMITS.events} events.</p>
        ) : null}
      </div>

      {events.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gold-500/50 bg-ivory-50 px-4 py-5 text-center text-[15px] leading-[1.7] text-ink-600">
          No events yet. Add the programme above — the countdown follows the main event.
        </p>
      ) : (
        <ol className="space-y-4">
          {events.map((event, index) => {
            const path = `content.events.${index}`;
            const hasError = Object.keys(errors).some((key) => key.startsWith(`${path}.`));
            const open = hasError || !collapsed.has(event.id);
            const when = formatEventWhen(event);
            const isMain = event.id === mainId;
            const bodyId = `studio-event-${event.id}`;
            return (
              <li
                key={event.id}
                data-item-id={event.id}
                className={cn(
                  "rounded-xl border bg-ivory-50/60",
                  isMain ? "border-gold-500/70" : "border-gold-500/30",
                )}
              >
                <div className="flex items-start gap-1 p-2 ps-3">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={bodyId}
                    onClick={() => toggleCollapsed(event.id)}
                    className="flex min-h-11 min-w-0 flex-1 items-start gap-2 rounded-lg py-1.5 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700"
                  >
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "mt-1 size-5 shrink-0 text-ink-500 transition-transform duration-300 ease-luxe",
                        !open && "-rotate-90",
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block font-serif text-base leading-[1.6] font-semibold break-words text-maroon-900">
                        {event.title.trim() || `অনুষ্ঠান ${toBnDigits(index + 1)}`}
                        {isMain ? (
                          <span className="ms-2 inline-block rounded-full bg-gold-100 px-2 align-middle font-sans text-[15px] leading-[1.5] font-medium text-gold-800">
                            Main
                          </span>
                        ) : null}
                      </span>
                      <span className="block text-[15px] leading-[1.6] text-ink-500">
                        {when || "Date not set"}
                        {event.venue.trim() ? ` · ${event.venue.trim()}` : ""}
                      </span>
                    </span>
                  </button>
                  <ListControls
                    itemId={event.id}
                    index={index}
                    count={events.length}
                    noun="event"
                    full={full}
                    onMove={(from, to) => setEvents((items) => moveItem(items, from, to))}
                    onDuplicate={duplicate}
                    onRemove={(at) => setEvents((items) => items.filter((_, i) => i !== at))}
                  />
                </div>

                <div id={bodyId} hidden={!open} className="border-t border-gold-500/20 px-4 pt-4 pb-5">
                  <div className="grid gap-4 @md:grid-cols-2">
                    <Field label="Event name" className="@md:col-span-2" error={errors[`${path}.title`]}>
                      <Input
                        lang="bn"
                        value={event.title}
                        maxLength={LIMITS.title}
                        placeholder="শুভ বিবাহ"
                        onChange={(e) => patchEvent(event.id, { title: e.target.value })}
                      />
                    </Field>
                    <Field label="Date" error={errors[`${path}.date`]}>
                      <Input
                        type="date"
                        value={event.date}
                        onChange={(e) => patchEvent(event.id, { date: e.target.value })}
                      />
                    </Field>
                    <Field label="Time" optionalText="Dhaka" error={errors[`${path}.time`]}>
                      <Input
                        type="time"
                        value={event.time}
                        leading={<Clock />}
                        onChange={(e) => patchEvent(event.id, { time: e.target.value })}
                      />
                    </Field>
                    <Field label="Venue" className="@md:col-span-2" error={errors[`${path}.venue`]}>
                      <Input
                        lang="bn"
                        value={event.venue}
                        maxLength={LIMITS.shortText}
                        placeholder="লেকশোর কনভেনশন হল"
                        leading={<MapPin />}
                        onChange={(e) => patchEvent(event.id, { venue: e.target.value })}
                      />
                    </Field>
                    <Field label="Address" optionalText="optional" className="@md:col-span-2" error={errors[`${path}.address`]}>
                      <Textarea
                        lang="bn"
                        rows={2}
                        autoGrow
                        maxLength={LIMITS.address}
                        value={event.address}
                        placeholder="রোড ৪১, গুলশান-২, ঢাকা"
                        onChange={(e) => patchEvent(event.id, { address: e.target.value })}
                      />
                    </Field>
                    <Field
                      label="Google Maps link"
                      optionalText="optional"
                      className="@md:col-span-2"
                      hint="Empty → a map search for the venue and address."
                      error={errors[`${path}.maps_url`]}
                    >
                      <Input
                        type="url"
                        inputMode="url"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={event.maps_url}
                        maxLength={LIMITS.url}
                        placeholder="https://maps.app.goo.gl/…"
                        onChange={(e) => patchEvent(event.id, { maps_url: e.target.value })}
                      />
                    </Field>
                    <Field label="Dress code" optionalText="optional" error={errors[`${path}.dress_code`]}>
                      <Input
                        lang="bn"
                        value={event.dress_code}
                        maxLength={LIMITS.shortText}
                        leading={<Shirt />}
                        placeholder="ঐতিহ্যবাহী পোশাক"
                        onChange={(e) => patchEvent(event.id, { dress_code: e.target.value })}
                      />
                    </Field>
                    <Field label="Note" optionalText="optional" error={errors[`${path}.note`]}>
                      <Input
                        lang="bn"
                        value={event.note}
                        maxLength={LIMITS.address}
                        placeholder="মধ্যাহ্নভোজের আয়োজন থাকবে"
                        onChange={(e) => patchEvent(event.id, { note: e.target.value })}
                      />
                    </Field>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg @md:col-span-2">
                      <input
                        type="radio"
                        name="studio-main-event"
                        checked={isMain}
                        onChange={() => setMain(event.id)}
                        className="size-5 shrink-0 cursor-pointer accent-maroon-900"
                      />
                      <span className="text-base leading-[1.6] text-ink-800">
                        Main event — the countdown counts to this one
                        {isMain && !event.date ? (
                          <span className="block text-[15px] text-amber-800">
                            Add a date so the countdown can use it.
                          </span>
                        ) : null}
                      </span>
                    </label>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
