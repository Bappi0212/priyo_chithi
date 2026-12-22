"use client";

import {
  AudioLines,
  BookHeart,
  CalendarDays,
  Images,
  Link2,
  MessageSquareText,
  Settings2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDialog, useToast } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client/api";
import { toBnDigits } from "@/lib/bn";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import {
  getMetaDescription,
  getMetaTitle,
  hasEvents,
  TYPE_LABELS,
} from "@/lib/invitation";
import { getThemesForType, isThemeForType } from "@/lib/themes";
import type {
  GuestWish,
  Invitation,
  InvitationContent,
  InvitationType,
  PublicBrand,
  ThemeId,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { parseSrt } from "@/lib/voice";
import { invitationInputSchema, zodErrorToFields } from "@/lib/validation";
import { BasicsFields } from "./basics-section";
import { HighlightsFields, HonoreeFields } from "./birthday-sections";
import { CopyFields } from "./copy-section";
import { EventsFields } from "./events-section";
import { LivePreview } from "./live-preview";
import { GalleryFields, GuestFields } from "./media-sections";
import {
  buildPreviewInvitation,
  createNewDraft,
  draftFromInvitation,
  resolveDraft,
  sectionForPath,
  sectionsWithErrors,
  serializeDraft,
  suggestTitle,
  switchDraftType,
  toInvitationInput,
  visibleSections,
  type AutoFlags,
  type ContentUpdater,
  type SectionId,
  type StudioDraft,
} from "./model";
import { ThemePicker, TypeSwitcher } from "./pickers";
import { SharePreviewCard } from "./share-card";
import { StudioSection } from "./studio-section";
import { StudioTopBar, type StudioView } from "./studio-top-bar";
import { VoiceFields } from "./voice-section";
import { CoupleFields, StoryFields } from "./wedding-sections";
import { LetterFields, RecipientFields } from "./wish-sections";

export interface InvitationStudioProps {
  /** The saved invitation (edit), or `null` for a fresh draft. */
  invitation: Invitation | null;
  /** A few real guest wishes shown in the preview's wish wall. */
  wishes: GuestWish[];
  brand: PublicBrand;
  /** Share-card path of the saved invitation (`getOgImagePath`), computed on the server. */
  ogImagePath: string | null;
}

interface SectionMeta {
  icon: LucideIcon;
  title: string;
  titleBn: string;
}

const PEOPLE_META: Record<InvitationType, SectionMeta> = {
  wedding: { icon: Users, title: "Bride & groom", titleBn: "বর ও কনে" },
  birthday_invite: { icon: Users, title: "Birthday star", titleBn: "যার জন্মদিন" },
  birthday_wish: { icon: Users, title: "Recipient & sender", titleBn: "প্রাপক ও প্রেরক" },
};

const STORY_META: Record<InvitationType, SectionMeta> = {
  wedding: { icon: BookHeart, title: "Love story", titleBn: "আমাদের গল্প" },
  birthday_invite: { icon: BookHeart, title: "Party highlights", titleBn: "আয়োজন" },
  birthday_wish: { icon: BookHeart, title: "The letter", titleBn: "চিঠি" },
};

const STATIC_META: Record<"basics" | "voice" | "copy" | "events" | "gallery" | "guests", SectionMeta> = {
  voice: { icon: AudioLines, title: "Voiceover & SRT", titleBn: "ভয়েসওভার ও SRT সিঙ্ক" },
  basics: { icon: Link2, title: "Link & basics", titleBn: "লিংক ও মৌলিক তথ্য" },
  copy: { icon: MessageSquareText, title: "Cover & message", titleBn: "ছবি ও বার্তা" },
  events: { icon: CalendarDays, title: "Events", titleBn: "অনুষ্ঠানসূচি" },
  gallery: { icon: Images, title: "Photo gallery", titleBn: "গ্যালারি" },
  guests: { icon: Settings2, title: "Guests & music", titleBn: "অতিথি ও সংগীত" },
};

const DEFAULT_OPEN: readonly SectionId[] = ["basics", "people", "copy", "events"];

function sectionMeta(id: SectionId, type: InvitationType): SectionMeta {
  if (id === "people") return PEOPLE_META[type];
  if (id === "story") return STORY_META[type];
  return STATIC_META[id];
}

interface ServerErrors {
  fields: Record<string, string>;
  /** The draft they were reported for; any edit retires them. */
  draft: StudioDraft;
}

/**
 * The create / edit studio. Owns the draft; every section edits a slice of
 * it through small updaters. The live preview, validation and the unsaved
 * indicator are all derived from the draft during render.
 */
export function InvitationStudio({ invitation, wishes, brand, ogImagePath }: InvitationStudioProps) {
  const router = useRouter();
  const toast = useToast();
  const desktop = useMediaQuery("(min-width: 1024px)");

  const [saved, setSaved] = useState<Invitation | null>(invitation);
  const [draft, setDraft] = useState<StudioDraft>(() =>
    invitation ? draftFromInvitation(invitation) : createNewDraft(),
  );
  const [auto, setAuto] = useState<AutoFlags>(() =>
    invitation ? { slug: false, title: false } : { slug: true, title: true },
  );
  const [baseline, setBaseline] = useState(() =>
    serializeDraft(
      invitation
        ? draftFromInvitation(invitation)
        : resolveDraft(createNewDraft(), { slug: true, title: true }),
    ),
  );
  // The theme last used with each type, so switching away and back keeps the chosen look.
  const [themeByType, setThemeByType] = useState<Partial<Record<InvitationType, ThemeId>>>({});
  const [openSections, setOpenSections] = useState<ReadonlySet<SectionId>>(
    () => new Set(DEFAULT_OPEN),
  );
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<ServerErrors | null>(null);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<StudioView>("edit");
  const [focusRequest, setFocusRequest] = useState(0);
  const [pendingLeave, setPendingLeave] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const resolved = useMemo(() => resolveDraft(draft, auto), [draft, auto]);
  const input = useMemo(() => toInvitationInput(resolved), [resolved]);
  const dirty = useMemo(() => serializeDraft(resolved) !== baseline, [resolved, baseline]);

  const clientErrors = useMemo(() => {
    if (!showErrors) return {};
    const parsed = invitationInputSchema.safeParse(input);
    return parsed.success ? {} : zodErrorToFields(parsed.error);
  }, [showErrors, input]);
  const errors = useMemo(
    () => ({
      ...clientErrors,
      ...(serverErrors && serverErrors.draft === draft ? serverErrors.fields : {}),
    }),
    [clientErrors, serverErrors, draft],
  );

  const errorCounts = useMemo(() => {
    const counts = new Map<SectionId, number>();
    for (const path of Object.keys(errors)) {
      const section = sectionForPath(draft.type, path);
      if (section) counts.set(section, (counts.get(section) ?? 0) + 1);
    }
    return counts;
  }, [errors, draft.type]);

  const previewInvitation = useMemo(
    () => buildPreviewInvitation(resolved, saved),
    [resolved, saved],
  );

  /* ---------------- updaters ---------------- */

  const setContent: ContentUpdater = useCallback(
    (update) => setDraft((current) => ({ ...current, content: update(current.content) })),
    [],
  );
  const contentSlice = <K extends "wedding" | "birthday" | "wish">(key: K) =>
    (update: (value: InvitationContent[K]) => InvitationContent[K]) =>
      setContent((content) => ({ ...content, [key]: update(content[key]) }));

  const toggleSection = (id: SectionId) =>
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const changeType = (type: InvitationType) => {
    if (type === draft.type) return;
    setThemeByType((current) => ({ ...current, [draft.type]: draft.theme }));
    const remembered = themeByType[type];
    setDraft((current) => {
      const next = switchDraftType(current, type);
      return remembered && isThemeForType(remembered, type) ? { ...next, theme: remembered } : next;
    });
    setOpenSections((current) => new Set(current).add("people"));
  };

  /* ---------------- saving ---------------- */

  const revealErrors = (fields: Record<string, string>) => {
    const sections = sectionsWithErrors(draft.type, fields);
    setOpenSections((current) => new Set([...current, ...sections]));
    setView("edit");
    setFocusRequest((value) => value + 1);
  };

  const save = async () => {
    if (saving) return;
    const parsed = invitationInputSchema.safeParse(input);
    if (!parsed.success) {
      const fields = zodErrorToFields(parsed.error);
      setShowErrors(true);
      revealErrors(fields);
      const hidden = Object.keys(fields).every((path) => sectionForPath(draft.type, path) === null);
      toast.error(
        "Some fields need attention",
        hidden
          ? `${Object.values(fields)[0]} (in another event type's details)`
          : Object.values(fields)[0],
      );
      return;
    }

    const submitted = draft;
    const submittedAuto = auto;
    setSaving(true);
    const result = saved
      ? await apiFetch<{ invitation: Invitation }>(
          `/api/admin/invitations/${encodeURIComponent(saved.id)}`,
          { method: "PATCH", json: parsed.data },
        )
      : await apiFetch<{ invitation: Invitation }>("/api/admin/invitations", {
          method: "POST",
          json: parsed.data,
        });
    setSaving(false);

    if (!result.ok) {
      const fields = result.error.fields ?? {};
      if (Object.keys(fields).length > 0) {
        setServerErrors({ fields, draft: submitted });
        revealErrors(fields);
      }
      toast.error(
        result.error.code === "slug_taken" ? "That link is already taken" : "Could not save",
        result.error.code === "slug_taken"
          ? "Choose another link — your changes are still here."
          : `${getErrorMessage(result)} Your changes are still here.`,
      );
      return;
    }

    const stored = result.data.invitation;
    const storedDraft = draftFromInvitation(stored);
    setSaved(stored);
    setBaseline(serializeDraft(storedDraft));
    setAuto({ slug: false, title: false });
    // Keep anything typed while the request was in flight.
    setDraft((current) => (current === submitted ? storedDraft : resolveDraft(current, submittedAuto)));
    setShowErrors(false);
    setServerErrors(null);

    if (saved) {
      toast.success("Saved", "পরিবর্তনগুলো সংরক্ষিত হয়েছে।");
      router.refresh();
    } else {
      toast.success("Invitation created", "নতুন চিঠিটি তৈরি হয়েছে।");
      router.replace(`/admin/edit/${encodeURIComponent(stored.id)}`);
    }
  };

  // Ctrl/⌘+S saves; the handler always sees the latest draft through the ref.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Warn before closing or reloading the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // In-app links (back arrow, sidebar, dashboard) would silently drop unsaved work:
  // ask first. Modified clicks, new-tab and cross-origin links are left alone.
  useEffect(() => {
    if (!dirty) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingLeave(`${url.pathname}${url.search}${url.hash}`);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [dirty]);

  // After a failed save: bring the first invalid field into view and focus it.
  useEffect(() => {
    if (focusRequest === 0) return;
    const frame = requestAnimationFrame(() => {
      const form = formRef.current;
      if (!form) return;
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const field = form.querySelector<HTMLElement>('[aria-invalid="true"]');
      const target = field ?? form.querySelector<HTMLElement>("[data-invalid]");
      if (!target) return;
      target.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
      if (field) field.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest]);

  /* ---------------- rendering ---------------- */

  const { type, content } = resolved;
  const sections = visibleSections(type);
  const heading = saved
    ? resolved.title.trim() || saved.title || "Untitled invitation"
    : "New invitation";
  const savedMetaSource = saved ?? null;

  const renderSection = (id: SectionId) => {
    switch (id) {
      case "basics":
        return (
          <BasicsFields
            draft={resolved}
            autoSlug={auto.slug}
            autoTitle={auto.title}
            suggestedTitle={suggestTitle(resolved)}
            onTitle={(title) => {
              setAuto((current) => ({ ...current, title: false }));
              setDraft((current) => ({ ...current, title }));
            }}
            onUseSuggestedTitle={() => setAuto((current) => ({ ...current, title: true }))}
            onSlug={(slug) => {
              setAuto((current) => ({ ...current, slug: false }));
              setDraft((current) => ({ ...current, slug }));
            }}
            onRegenerateSlug={() => setAuto((current) => ({ ...current, slug: true }))}
            onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
            errors={errors}
            domain={brand.domain}
            savedSlug={saved?.slug ?? null}
            savedId={saved?.id}
            isDemo={saved?.is_demo ?? false}
          />
        );
      case "people":
        if (type === "wedding") {
          return <CoupleFields wedding={content.wedding} onChange={contentSlice("wedding")} errors={errors} />;
        }
        if (type === "birthday_invite") {
          return <HonoreeFields birthday={content.birthday} onChange={contentSlice("birthday")} errors={errors} />;
        }
        return <RecipientFields wish={content.wish} onChange={contentSlice("wish")} errors={errors} />;
      case "story":
        if (type === "wedding") {
          return <StoryFields wedding={content.wedding} onChange={contentSlice("wedding")} errors={errors} />;
        }
        if (type === "birthday_invite") {
          return <HighlightsFields birthday={content.birthday} onChange={contentSlice("birthday")} errors={errors} />;
        }
        return <LetterFields wish={content.wish} onChange={contentSlice("wish")} errors={errors} />;
      case "voice":
        return <VoiceFields wish={content.wish} onChange={contentSlice("wish")} errors={errors} />;
      case "copy":
        return <CopyFields type={type} content={content} onChange={setContent} errors={errors} />;
      case "events":
        return <EventsFields type={type} content={content} onChange={setContent} errors={errors} />;
      case "gallery":
        return <GalleryFields type={type} content={content} onChange={setContent} errors={errors} />;
      case "guests":
        return <GuestFields type={type} content={content} onChange={setContent} errors={errors} />;
    }
  };

  return (
    <div>
      <StudioTopBar
        heading={heading}
        isNew={!saved}
        dirty={dirty}
        saving={saving}
        onSave={() => void save()}
        savedSlug={saved?.slug ?? null}
        domain={brand.domain}
        view={view}
        onViewChange={setView}
      />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-10">
        <form
          ref={formRef}
          id="studio-form"
          noValidate
          onSubmit={(event) => event.preventDefault()}
          aria-label="Invitation details"
          className={cn("@container min-w-0 space-y-4", view === "preview" && "hidden lg:block")}
        >
          <section
            aria-labelledby="studio-type-heading"
            className="rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card sm:p-5"
          >
            <h2
              id="studio-type-heading"
              className="mb-3 flex flex-wrap items-baseline gap-x-2 font-serif text-[17px] leading-[1.5] font-semibold text-maroon-900"
            >
              Event type
              <span className="font-sans text-[15px] font-normal text-gold-700">অনুষ্ঠানের ধরন</span>
            </h2>
            <TypeSwitcher value={type} onChange={changeType} />
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-500">
              Switching keeps everything you typed — switch back any time.
            </p>

            <h2 className="mt-6 mb-3 flex flex-wrap items-baseline gap-x-2 font-serif text-[17px] leading-[1.5] font-semibold text-maroon-900">
              Visual theme
              <span className="font-sans text-[15px] font-normal text-gold-700">থিম</span>
            </h2>
            <ThemePicker
              type={type}
              value={resolved.theme}
              onChange={(theme: ThemeId) => setDraft((current) => ({ ...current, theme }))}
            />
            {errors.theme || errors.type ? (
              <p role="alert" className="mt-2 text-[15px] leading-[1.65] font-medium text-red-700">
                {errors.theme ?? errors.type}
              </p>
            ) : null}
          </section>

          {sections.map((id) => {
            const meta = sectionMeta(id, type);
            const count = errorCounts.get(id) ?? 0;
            return (
              <div key={id} data-invalid={count > 0 ? "" : undefined}>
                <StudioSection
                  id={id}
                  icon={meta.icon}
                  title={meta.title}
                  titleBn={meta.titleBn}
                  summary={sectionSummary(id, resolved)}
                  open={openSections.has(id)}
                  onToggle={toggleSection}
                  errorCount={count}
                >
                  {renderSection(id)}
                </StudioSection>
                {id === "basics" && savedMetaSource && ogImagePath ? (
                  <div className="mt-4">
                    <SharePreviewCard
                      imagePath={ogImagePath}
                      title={getMetaTitle(savedMetaSource)}
                      description={getMetaDescription(savedMetaSource)}
                      domain={brand.domain}
                      stale={dirty}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}

          {errors._form ? (
            <p role="alert" className="text-base leading-[1.7] text-red-700">
              {errors._form}
            </p>
          ) : null}
        </form>

        <aside
          aria-label="Live preview"
          className={cn(
            "min-w-0 lg:sticky lg:top-[6.5rem] lg:flex lg:h-[calc(100dvh-8rem)] lg:flex-col",
            view === "edit" && "hidden",
          )}
        >
          <LivePreview
            invitation={previewInvitation}
            wishes={wishes}
            brand={brand}
            fit={desktop ? "contain" : "width"}
            className="lg:flex-1"
          />
          <p className="mt-3 text-center text-[15px] leading-[1.6] text-ink-500">
            {TYPE_LABELS[type].en} · {getThemesForType(type).find((t) => t.id === resolved.theme)?.name_en}
          </p>
        </aside>
      </div>

      <ConfirmDialog
        open={pendingLeave !== null}
        onOpenChange={(open) => {
          if (!open) setPendingLeave(null);
        }}
        title="Leave without saving?"
        description="You have changes that are not saved yet. If you leave now they will be lost. সংরক্ষণ না করে গেলে পরিবর্তনগুলো হারিয়ে যাবে।"
        confirmLabel="Leave page"
        cancelLabel="Keep editing"
        onConfirm={() => {
          if (pendingLeave) router.push(pendingLeave);
        }}
      />
    </div>
  );
}

/** One-line state of a collapsed section. */
function sectionSummary(id: SectionId, draft: StudioDraft): string | undefined {
  const { content, type } = draft;
  switch (id) {
    case "basics":
      return [draft.slug ? `/${draft.slug}` : "No link yet", draft.is_active ? "live" : "paused"].join(" · ");
    case "events": {
      const count = content.events.length;
      return count === 0 ? "No events yet" : `${count} ${count === 1 ? "event" : "events"}`;
    }
    case "gallery": {
      const count = content.gallery.length;
      return count === 0 ? "No photos yet" : `${count} ${count === 1 ? "photo" : "photos"}`;
    }
    case "story":
      if (type === "wedding") return `${content.wedding.story.length} chapters`;
      if (type === "birthday_invite") return `${content.birthday.highlights.length} highlights`;
      return content.wish.letter_body.trim() ? "Letter written" : "Letter not written yet";
    case "voice": {
      const { wish } = content;
      if (!wish.voice_enabled) return "Voiceover off";
      const cues = wish.voice_srt.trim() ? parseSrt(wish.voice_srt).length : 0;
      return cues > 0 ? `Voiceover on · ${toBnDigits(cues)}টি লাইন` : "Voiceover on · no subtitles";
    }
    case "guests":
      return [
        hasEvents(type) ? (content.rsvp_enabled ? "RSVP on" : "RSVP off") : null,
        content.wishes_enabled ? "wishes on" : "wishes off",
        content.music_enabled ? "music on" : "music off",
      ]
        .filter(Boolean)
        .join(" · ");
    default:
      return undefined;
  }
}
