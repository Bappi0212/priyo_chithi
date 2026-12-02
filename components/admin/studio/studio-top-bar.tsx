"use client";

import { ArrowLeft, ExternalLink, PencilLine, Save, Smartphone } from "lucide-react";
import Link from "next/link";
import { Button, ButtonLink, CopyButton, SegmentedControl, useToast } from "@/components/ui";
import { getShareOrigin } from "@/lib/site";
import { cn } from "@/lib/utils";

export type StudioView = "edit" | "preview";

export interface StudioTopBarProps {
  heading: string;
  isNew: boolean;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  /** Persisted slug; links appear only once the invitation exists. */
  savedSlug: string | null;
  domain: string;
  view: StudioView;
  onViewChange: (view: StudioView) => void;
}

const VIEW_OPTIONS = [
  { value: "edit", label: "Edit", icon: <PencilLine /> },
  { value: "preview", label: "Preview", icon: <Smartphone /> },
] as const;

function LiveLinkActions({ slug, domain, className }: { slug: string; domain: string; className?: string }) {
  const toast = useToast();
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <ButtonLink
        href={`/${slug}`}
        newTab
        variant="ghost"
        size="sm"
        leftIcon={<ExternalLink />}
        aria-label="Open live page"
        className="px-3"
      >
        <span className="hidden xl:inline">Open live page</span>
      </ButtonLink>
      <CopyButton
        value={() => `${getShareOrigin(domain)}/${slug}`}
        variant="ghost"
        size="sm"
        aria-label="Copy link"
        label={<span className="hidden xl:inline">Copy link</span>}
        copiedLabel={<span className="hidden xl:inline">Copied</span>}
        className="px-3"
        onCopied={() => toast.success("লিংক কপি হয়েছে", "Paste it into WhatsApp or Messenger.")}
      />
    </div>
  );
}

/** Sticky studio header: back, title, save state, Save, and the live-link actions. */
export function StudioTopBar({
  heading,
  isNew,
  dirty,
  saving,
  onSave,
  savedSlug,
  domain,
  view,
  onViewChange,
}: StudioTopBarProps) {
  let status: { text: string; dot: string };
  if (saving) status = { text: "Saving…", dot: "bg-gold-500 animate-pulse" };
  else if (dirty) status = { text: "Unsaved changes", dot: "bg-amber-500" };
  else if (isNew) status = { text: "Not saved yet", dot: "bg-ink-400" };
  else status = { text: "All changes saved", dot: "bg-emerald-600" };

  return (
    <div className="sticky top-14 z-20 -mx-4 -mt-6 mb-5 border-b border-gold-500/30 bg-ivory-50/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:-mt-10 lg:mb-8 lg:px-10">
      <div className="flex min-h-16 items-center gap-2 py-2.5 sm:gap-3">
        <Link
          href="/admin"
          aria-label="Back to dashboard"
          title="Back to dashboard"
          className="-ms-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-700 transition-colors duration-200 hover:bg-maroon-900/[0.06] hover:text-maroon-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </Link>

        <div className="min-w-0 flex-1">
          <h1
            title={heading}
            className="font-serif text-lg leading-[1.6] font-semibold break-words text-maroon-900 max-sm:truncate sm:text-xl"
          >
            {heading}
          </h1>
          <p
            role="status"
            className="flex items-center gap-1.5 text-[15px] leading-[1.5] text-ink-600"
          >
            <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", status.dot)} />
            {status.text}
          </p>
        </div>

        {savedSlug ? (
          <LiveLinkActions slug={savedSlug} domain={domain} className="shrink-0 max-sm:hidden" />
        ) : null}

        <Button
          variant="primary"
          size="sm"
          loading={saving}
          loadingText="Saving"
          leftIcon={<Save />}
          onClick={onSave}
          aria-keyshortcuts="Control+S Meta+S"
          className="shrink-0"
        >
          {isNew ? "Create" : "Save"}
        </Button>
      </div>

      <div className="flex items-center gap-2 pb-3 lg:hidden">
        <SegmentedControl
          aria-label="Studio view"
          options={VIEW_OPTIONS}
          value={view}
          onChange={onViewChange}
          fullWidth
          size="sm"
          className="min-w-0 flex-1"
        />
        {/* On phones the title needs the whole header row, so the link actions sit beside the view switch. */}
        {savedSlug ? <LiveLinkActions slug={savedSlug} domain={domain} className="shrink-0 sm:hidden" /> : null}
      </div>
    </div>
  );
}
