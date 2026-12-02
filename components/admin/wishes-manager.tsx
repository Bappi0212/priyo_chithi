"use client";

import {
  ArrowLeft,
  Download,
  ExternalLink,
  MessageSquareHeart,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Badge,
  ButtonLink,
  buttonClasses,
  ConfirmDialog,
  CopyButton,
  EmptyState,
  IconButton,
  SegmentedControl,
  useToast,
} from "@/components/ui";
import { formatBnDateTimeFromIso } from "@/lib/bn";
import { apiFetch, getErrorMessage } from "@/lib/client/api";
import { hasEvents, TYPE_LABELS } from "@/lib/invitation";
import { displayLink, getShareOrigin } from "@/lib/site";
import type { GuestWish, InvitationType } from "@/lib/types";
import { AdminContainer, AdminPageHeader } from "./page-header";
import { firstGrapheme } from "./text";

export interface WishesManagerProps {
  invitation: {
    id: string;
    slug: string;
    type: InvitationType;
    title: string;
    displayName: string;
    wishesEnabled: boolean;
  };
  /** Display domain from the site settings. */
  domain: string;
  wishes: GuestWish[];
}

type Filter = "all" | "yes" | "no" | "unspecified";

const FILTER_LABELS: Record<Filter, string> = {
  all: "All",
  yes: "Attending",
  no: "Not attending",
  unspecified: "Wishes only",
};

function Tile({
  icon: Icon,
  label,
  bn,
  value,
}: {
  icon: typeof Users;
  label: string;
  bn: string;
  value: number;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card">
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-full border border-gold-500/40 bg-gold-50 text-gold-700"
      >
        <Icon className="size-[18px]" />
      </span>
      <p className="mt-3 font-serif text-3xl leading-[1.3] font-semibold text-maroon-900">
        {value}
      </p>
      <p className="text-base leading-[1.5] font-semibold text-ink-800">{label}</p>
      <p className="text-[15px] leading-[1.6] text-ink-500">{bn}</p>
    </div>
  );
}

function AttendanceBadge({ wish }: { wish: GuestWish }) {
  if (wish.attending === "yes") {
    return (
      <Badge tone="success" dot>
        Attending · {wish.guest_count} {wish.guest_count === 1 ? "guest" : "guests"}
      </Badge>
    );
  }
  if (wish.attending === "no") {
    return (
      <Badge tone="danger" dot>
        Not attending
      </Badge>
    );
  }
  return <Badge tone="neutral">Wish only</Badge>;
}

export function WishesManager({ invitation, domain, wishes }: WishesManagerProps) {
  const router = useRouter();
  const toast = useToast();

  // Local copy so a deleted wish disappears at once; resynced when the server sends new rows.
  const [source, setSource] = useState(wishes);
  const [rows, setRows] = useState(wishes);
  if (wishes !== source) {
    setSource(wishes);
    setRows(wishes);
  }

  const [filter, setFilter] = useState<Filter>("all");
  const [pendingDelete, setPendingDelete] = useState<GuestWish | null>(null);

  const yes = rows.filter((wish) => wish.attending === "yes");
  const stats = {
    total: rows.length,
    yes: yes.length,
    no: rows.filter((wish) => wish.attending === "no").length,
    guests: yes.reduce((sum, wish) => sum + wish.guest_count, 0),
  };
  const visible =
    filter === "all" ? rows : rows.filter((wish) => wish.attending === filter);

  const deleteWish = async (wish: GuestWish) => {
    const result = await apiFetch(`/api/admin/wishes/${wish.id}`, { method: "DELETE" });
    if (!result.ok) throw new Error(getErrorMessage(result));
    setRows((current) => current.filter((entry) => entry.id !== wish.id));
    toast.success("Wish deleted", `From ${wish.name}`);
    router.refresh();
  };

  // Birthday wish letters have no RSVP, so attendance tiles and filters would only show zeros.
  const hasRsvp = hasEvents(invitation.type);
  const liveLink = () => `${getShareOrigin(domain)}/${invitation.slug}`;
  const exportHref = `/api/admin/invitations/${invitation.id}/wishes/export`;

  return (
    <AdminContainer>
      <AdminPageHeader
        back={
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg text-base font-medium text-maroon-800 hover:text-maroon-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Dashboard · ড্যাশবোর্ড
          </Link>
        }
        title={hasRsvp ? "Wishes & RSVPs" : "Wishes"}
        titleBn={hasRsvp ? "শুভেচ্ছা ও RSVP" : "শুভেচ্ছা"}
        description={
          <>
            <span className="font-semibold text-ink-900">{invitation.title}</span>
            <span className="mx-2 text-gold-600" aria-hidden="true">
              ·
            </span>
            {TYPE_LABELS[invitation.type].en}
          </>
        }
        actions={
          <a
            href={exportHref}
            download
            className={buttonClasses({ variant: "primary", size: "md", fullWidth: true }, "sm:w-auto")}
          >
            <Download aria-hidden="true" className="size-[1.2em]" />
            <span>Export CSV</span>
          </a>
        }
      />

      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 text-base leading-[1.7] break-all text-ink-800">
          {displayLink(domain, invitation.slug)}
        </p>
        <div className="flex flex-wrap gap-2">
          <CopyButton
            value={liveLink}
            label="Copy link"
            copiedLabel="কপি হয়েছে"
            onCopied={() => toast.success({ title: "কপি হয়েছে", description: "Link copied" })}
          />
          <ButtonLink
            href={`/${invitation.slug}`}
            newTab
            prefetch={false}
            variant="secondary"
            size="sm"
            leftIcon={<ExternalLink />}
          >
            Open page
          </ButtonLink>
        </div>
      </div>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <Tile icon={MessageSquareHeart} label="Total wishes" bn="মোট শুভেচ্ছা" value={stats.total} />
        {hasRsvp ? (
          <>
            <Tile icon={UserCheck} label="Attending" bn="আসছেন" value={stats.yes} />
            <Tile icon={UserX} label="Not attending" bn="আসতে পারছেন না" value={stats.no} />
            <Tile icon={Users} label="Total guests" bn="মোট অতিথি" value={stats.guests} />
          </>
        ) : null}
      </section>

      <section aria-label="Guest wishes" className="mt-8 sm:mt-10">
        {hasRsvp ? (
          <div className="mb-4 overflow-x-auto pb-1 scrollbar-none">
            <SegmentedControl
              aria-label="Filter wishes"
              options={(Object.keys(FILTER_LABELS) as Filter[]).map((value) => ({
                value,
                label: FILTER_LABELS[value],
              }))}
              value={filter}
              onChange={setFilter}
              size="sm"
            />
          </div>

        ) : null}
        <p aria-live="polite" className="mb-3 text-[15px] leading-[1.6] text-ink-600">
          Showing {visible.length} of {rows.length} {rows.length === 1 ? "wish" : "wishes"}
        </p>

        {rows.length === 0 ? (
          <EmptyState
            icon={<MessageSquareHeart />}
            title="No wishes yet"
            description={
              invitation.wishesEnabled
                ? "When guests send wishes or RSVPs from the invitation page, they appear here. এখনো কেউ শুভেচ্ছা পাঠাননি।"
                : "The guest wish wall is switched off for this invitation, so guests cannot send wishes. Turn it on in the editor."
            }
            action={
              invitation.wishesEnabled ? undefined : (
                <ButtonLink href={`/admin/edit/${invitation.id}`} variant="secondary">
                  Open editor
                </ButtonLink>
              )
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            compact
            title="Nothing in this view"
            description="No wishes match this filter. Try another one."
          />
        ) : (
          <ul className="space-y-3">
            {visible.map((wish) => (
              <li
                key={wish.id}
                className="rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold-500/50 bg-maroon-900 font-serif text-lg leading-[1.4] text-gold-200"
                  >
                    {firstGrapheme(wish.name, "?")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h3 className="font-serif text-[17px] leading-[1.5] font-semibold break-words text-maroon-900">
                        {wish.name}
                      </h3>
                      <AttendanceBadge wish={wish} />
                    </div>
                    <p className="text-[15px] leading-[1.7] text-ink-500">
                      {formatBnDateTimeFromIso(wish.created_at)}
                    </p>
                  </div>
                  <IconButton
                    aria-label={`Delete wish from ${wish.name}`}
                    title="Delete wish · মুছে ফেলুন"
                    variant="danger"
                    icon={<Trash2 />}
                    onClick={() => setPendingDelete(wish)}
                  />
                </div>
                {wish.message ? (
                  <p className="mt-3 text-base leading-[1.85] break-words whitespace-pre-wrap text-ink-800 sm:ms-[3.625rem]">
                    {wish.message}
                  </p>
                ) : (
                  <p className="mt-3 text-[15px] leading-[1.7] text-ink-500 italic sm:ms-[3.625rem]">
                    No message
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this wish?"
        description={
          pendingDelete ? (
            <>
              The wish from <strong className="font-semibold">{pendingDelete.name}</strong>{" "}
              will be removed from the invitation page and from your guest count.
            </>
          ) : undefined
        }
        confirmLabel="Delete wish"
        cancelLabel="Keep it"
        onConfirm={async () => {
          if (pendingDelete) await deleteWish(pendingDelete);
        }}
      />
    </AdminContainer>
  );
}
