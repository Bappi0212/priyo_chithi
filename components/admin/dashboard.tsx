"use client";

import {
  Cake,
  Gift,
  Heart,
  Link2,
  MessageSquareHeart,
  Plus,
  Search,
  SearchX,
  Sparkles,
  X,
  Mailbox,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState, type ReactNode } from "react";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Tabs,
  useToast,
} from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client/api";
import type { InvitationType } from "@/lib/types";
import type { DashboardInvitation } from "./dashboard-model";
import { InvitationRow } from "./invitation-row";
import { AdminContainer, AdminPageHeader } from "./page-header";

type Filter = "all" | InvitationType;

export interface DashboardProps {
  invitations: DashboardInvitation[];
  /** Display domain from the site settings. */
  domain: string;
}

function StatCard({
  icon: Icon,
  label,
  bn,
  value,
}: {
  icon: LucideIcon;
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

export function Dashboard({ invitations, domain }: DashboardProps) {
  const router = useRouter();
  const toast = useToast();

  // Local copy so a status switch can update instantly; resynced whenever the server sends new rows.
  const [source, setSource] = useState(invitations);
  const [items, setItems] = useState(invitations);
  if (invitations !== source) {
    setSource(invitations);
    setItems(invitations);
  }

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<DashboardInvitation | null>(null);

  const deferredQuery = useDeferredValue(query);
  const needle = deferredQuery.trim().toLowerCase();

  const count = (type: InvitationType) =>
    items.filter((item) => item.type === type).length;
  const totals = {
    links: items.length,
    // "Active" = guests can open it right now: switched on and not past its closing time.
    active: items.filter((item) => item.isActive && !item.isExpired).length,
    weddings: count("wedding"),
    birthdayInvites: count("birthday_invite"),
    birthdayWishes: count("birthday_wish"),
    wishes: items.reduce((sum, item) => sum + item.stats.total, 0),
  };

  const visible = items.filter(
    (item) =>
      (filter === "all" || item.type === filter) &&
      (needle === "" || item.searchText.includes(needle)),
  );

  const setBusy = (id: string, busy: boolean) =>
    setBusyIds((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  const patchActive = (id: string, isActive: boolean) =>
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, isActive } : item)),
    );

  const toggleActive = async (item: DashboardInvitation, next: boolean) => {
    patchActive(item.id, next);
    setBusy(item.id, true);
    const result = await apiFetch(`/api/admin/invitations/${item.id}`, {
      method: "PATCH",
      json: { is_active: next },
    });
    setBusy(item.id, false);
    if (!result.ok) {
      patchActive(item.id, !next);
      toast.error({
        title: "Could not change the status",
        description: getErrorMessage(result),
      });
      return;
    }
    toast.success(
      next ? "Link is live again" : "Link paused",
      next
        ? `${item.title} can be opened by guests.`
        : "Guests will see a polite “unavailable” page.",
    );
    router.refresh();
  };

  const deleteInvitation = async (item: DashboardInvitation) => {
    const result = await apiFetch(`/api/admin/invitations/${item.id}`, {
      method: "DELETE",
    });
    if (!result.ok) throw new Error(getErrorMessage(result));
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    toast.success("Invitation deleted", item.title);
    router.refresh();
  };

  const tabs: { value: Filter; label: string; badge: number }[] = [
    { value: "all", label: "All", badge: totals.links },
    { value: "wedding", label: "Wedding", badge: totals.weddings },
    { value: "birthday_invite", label: "Birthday Invite", badge: totals.birthdayInvites },
    { value: "birthday_wish", label: "Birthday Wish", badge: totals.birthdayWishes },
  ];

  const filtering = needle !== "" || filter !== "all";
  const clearFilters = () => {
    setQuery("");
    setFilter("all");
  };

  let list: ReactNode;
  if (items.length === 0) {
    list = (
      <EmptyState
        icon={<Mailbox />}
        title="No invitations yet"
        description="Create your first invitation page and share its link with your client. প্রথম চিঠিটি তৈরি করুন।"
        action={
          <ButtonLink href="/admin/new" leftIcon={<Plus />}>
            New invitation
          </ButtonLink>
        }
      />
    );
  } else if (visible.length === 0) {
    list = (
      <EmptyState
        icon={<SearchX />}
        title="No invitations match"
        description={
          needle
            ? `Nothing found for “${deferredQuery.trim()}”. Try a name, slug or title.`
            : "There are no invitations of this type yet."
        }
        action={
          filtering ? (
            <Button variant="secondary" onClick={clearFilters}>
              Clear search and filters
            </Button>
          ) : undefined
        }
      />
    );
  } else {
    list = (
      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:border-gold-500/30 xl:bg-white xl:shadow-card">
        <div
          aria-hidden="true"
          className="hidden items-center gap-6 border-b border-gold-500/30 bg-ivory-100 px-4 py-3 text-[13px] font-semibold tracking-wider text-ink-600 uppercase xl:flex"
        >
          <span className="flex-1">Invitation</span>
          <span className="w-44 shrink-0">Status · Wishes</span>
          <span className="w-[18.5rem] shrink-0 text-end">Actions</span>
        </div>
        <ul className="space-y-3 xl:space-y-0 xl:divide-y xl:divide-gold-500/20">
          {visible.map((item) => (
            <InvitationRow
              key={item.id}
              item={item}
              domain={domain}
              busy={busyIds.has(item.id)}
              onToggleActive={toggleActive}
              onDelete={setPendingDelete}
            />
          ))}
        </ul>
      </div>
    );
  }

  return (
    <AdminContainer>
      <AdminPageHeader
        title="Dashboard"
        titleBn="ড্যাশবোর্ড"
        description="Every client link in one place: share it, pause it, and read the wishes guests leave."
        actions={
          <ButtonLink
            href="/admin/new"
            size="lg"
            fullWidth
            leftIcon={<Plus />}
            className="sm:w-auto"
          >
            New invitation
          </ButtonLink>
        }
      />

      <section aria-label="Overview" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
        <StatCard icon={Link2} label="Total links" bn="মোট লিংক" value={totals.links} />
        <StatCard icon={Zap} label="Active links" bn="চালু লিংক" value={totals.active} />
        <StatCard icon={Heart} label="Weddings" bn="বিয়ের নিমন্ত্রণ" value={totals.weddings} />
        <StatCard icon={Cake} label="Birthday invites" bn="জন্মদিনের নিমন্ত্রণ" value={totals.birthdayInvites} />
        <StatCard icon={Gift} label="Birthday wishes" bn="জন্মদিনের শুভেচ্ছা" value={totals.birthdayWishes} />
        <StatCard icon={MessageSquareHeart} label="Guest wishes / RSVPs" bn="অতিথির শুভেচ্ছা" value={totals.wishes} />
      </section>

      <section aria-label="Invitations" className="mt-8 sm:mt-10">
        <div className="mb-5 space-y-3">
          <Field label="Search invitations" hideLabel>
            <Input
              type="search"
              name="q"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Search by title, link or name…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              leading={<Search />}
              trailing={
                query ? (
                  <IconButton
                    aria-label="Clear search"
                    size="sm"
                    variant="ghost"
                    icon={<X />}
                    onClick={() => setQuery("")}
                  />
                ) : undefined
              }
              frameClassName="max-w-xl"
            />
          </Field>
          <Tabs
            aria-label="Filter by invitation type"
            items={tabs}
            value={filter}
            onChange={setFilter}
          />
        </div>

        <p aria-live="polite" className="mb-3 flex items-center gap-2 text-[15px] leading-[1.6] text-ink-600">
          <Sparkles aria-hidden="true" className="size-4 text-gold-600" />
          {items.length === 0
            ? "No invitations yet"
            : `Showing ${visible.length} of ${items.length} ${items.length === 1 ? "invitation" : "invitations"}`}
        </p>

        {list}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this invitation?"
        description={
          pendingDelete ? (
            <>
              <strong className="font-semibold">{pendingDelete.title}</strong>{" "}
              ({pendingDelete.slug}) and all its guest wishes will be removed for good.
              The link will stop working immediately. এটি আর ফেরানো যাবে না।
            </>
          ) : undefined
        }
        confirmLabel="Delete invitation"
        cancelLabel="Keep it"
        onConfirm={async () => {
          if (pendingDelete) await deleteInvitation(pendingDelete);
        }}
      />
    </AdminContainer>
  );
}
