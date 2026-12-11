"use client";

import {
  CalendarClock,
  Check,
  ExternalLink,
  Link2,
  MessageSquareHeart,
  Pencil,
  Trash2,
} from "lucide-react";
import { PortraitPlaceholder } from "@/components/art";
import { WhatsAppIcon } from "@/components/icons";
import {
  Badge,
  ButtonLink,
  CopyButton,
  IconButton,
  SmartImage,
  Spinner,
  Switch,
  useToast,
} from "@/components/ui";
import { formatBnDateFromIso, formatBnDateTimeFromIso } from "@/lib/bn";
import { TYPE_LABELS } from "@/lib/invitation";
import { displayLink, getShareOrigin } from "@/lib/site";
import { resolveTheme, themeStyle } from "@/lib/themes";
import { buildClientDeliveryMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import type { DashboardInvitation } from "./dashboard-model";

export interface InvitationRowProps {
  item: DashboardInvitation;
  /** Display domain from the site settings. */
  domain: string;
  /** A status change is in flight. */
  busy: boolean;
  onToggleActive: (item: DashboardInvitation, next: boolean) => void;
  onDelete: (item: DashboardInvitation) => void;
}

/** Keeps every action 44px square once the row switches to the wide layout. */
const WIDE_ICON = "xl:w-11 xl:grow-0 xl:basis-auto xl:gap-0 xl:px-0";
const HALF = "basis-[calc(50%-0.25rem)] grow";

function WishSummary({ item }: { item: DashboardInvitation }) {
  const { stats } = item;
  if (stats.total === 0) {
    return <p className="text-[15px] leading-[1.6] text-ink-500">No wishes yet</p>;
  }
  return (
    <p className="text-[15px] leading-[1.6] text-ink-700">
      <span className="font-semibold text-maroon-900">
        {stats.total} {stats.total === 1 ? "wish" : "wishes"}
      </span>
      {item.type === "birthday_wish" ? null : (
        <span className="block text-ink-600">
          {stats.attending_yes} yes · {stats.attending_no} no · {stats.guests}{" "}
          {stats.guests === 1 ? "guest" : "guests"}
        </span>
      )}
    </p>
  );
}

export function InvitationRow({
  item,
  domain,
  busy,
  onToggleActive,
  onDelete,
}: InvitationRowProps) {
  const toast = useToast();
  const theme = resolveTheme(item.theme, item.type);
  const typeLabel = TYPE_LABELS[item.type];
  const shortLink = displayLink(domain, item.slug);
  const liveLink = () => `${getShareOrigin(domain)}/${item.slug}`;
  const statusId = `status-${item.id}`;
  const expiryId = `expiry-${item.id}`;
  // Paused wins over expired: the switch is the owner's own decision.
  const status = !item.isActive ? "paused" : item.isExpired ? "expired" : "live";

  const copied = (description: string) => () =>
    toast.success({ title: "কপি হয়েছে", description });
  const copyFailed = () =>
    toast.error({
      title: "Could not copy",
      description: "Your browser blocked clipboard access. Select the text and copy it by hand.",
    });

  return (
    <li className="rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card xl:flex xl:items-center xl:gap-6 xl:rounded-none xl:border-0 xl:shadow-none">
      <div className="flex min-w-0 gap-3.5 xl:flex-1">
        <div
          style={themeStyle(theme)}
          className="relative h-[4.5rem] w-14 shrink-0 overflow-hidden rounded-xl border border-gold-500/40 bg-ivory-200"
        >
          <SmartImage
            src={item.coverUrl}
            alt={`${item.title} cover`}
            fill
            sizes="56px"
            className="object-cover"
            fallback={
              <PortraitPlaceholder
                initial={item.initial}
                shape="rounded"
                variant="rich"
                className="w-full"
              />
            }
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-[17px] leading-[1.5] font-semibold break-words text-maroon-900">
            {item.title}
          </h3>
          {item.displayName && item.displayName !== item.title ? (
            <p className="text-[15px] leading-[1.65] break-words text-ink-600">
              {item.displayName}
            </p>
          ) : null}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="maroon">{typeLabel.en}</Badge>
            <Badge tone="neutral">
              <span aria-hidden="true" className="flex -space-x-1">
                {theme.swatches.map((color) => (
                  <span
                    key={color}
                    style={{ backgroundColor: color }}
                    className="size-3 rounded-full ring-1 ring-white"
                  />
                ))}
              </span>
              {theme.name_en}
            </Badge>
            {item.isDemo ? <Badge tone="gold">Demo</Badge> : null}
            {item.isExpired ? <Badge tone="danger">Expired</Badge> : null}
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[15px] leading-[1.6] text-ink-700">
            <Link2 aria-hidden="true" className="mt-1 size-4 shrink-0 text-gold-600" />
            <span className="min-w-0 break-all">{shortLink}</span>
          </p>
          <p className="text-[15px] leading-[1.6] text-ink-500">
            Created {formatBnDateFromIso(item.createdAt)}
          </p>
          {item.expiresAt ? (
            <p
              id={expiryId}
              className={cn(
                "mt-0.5 flex items-start gap-1.5 text-[15px] leading-[1.6]",
                item.isExpired ? "font-medium text-red-800" : "text-ink-600",
              )}
            >
              <CalendarClock aria-hidden="true" className="mt-1 size-4 shrink-0" />
              <span className="min-w-0">
                {item.isExpired ? "Closed" : "Closes"} {formatBnDateTimeFromIso(item.expiresAt)}
                {item.isExpired ? " — Edit to reopen" : ""}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-4 border-t border-gold-500/20 pt-3.5 xl:mt-0 xl:w-44 xl:shrink-0 xl:flex-col xl:items-start xl:justify-center xl:gap-2 xl:border-0 xl:pt-0">
        <div className="flex items-center gap-2.5">
          <Switch
            aria-labelledby={statusId}
            aria-describedby={item.expiresAt ? expiryId : undefined}
            checked={item.isActive}
            disabled={busy}
            onCheckedChange={(next) => onToggleActive(item, next)}
          />
          <span
            id={statusId}
            className={cn(
              "inline-flex items-center gap-1.5 text-base leading-[1.5] font-semibold",
              status === "live" && "text-emerald-800",
              status === "paused" && "text-ink-600",
              status === "expired" && "text-red-800",
            )}
          >
            {busy ? <Spinner size="1em" /> : null}
            {status === "live" ? "Active" : status === "paused" ? "Paused" : "Expired"}
          </span>
        </div>
        <div className="text-end xl:text-start">
          <WishSummary item={item} />
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2 xl:mt-0 xl:w-[18.5rem] xl:shrink-0 xl:flex-nowrap xl:justify-end xl:gap-1.5">
        <CopyButton
          value={liveLink}
          label={<span className="xl:sr-only">Copy link</span>}
          copiedLabel={<span className="xl:sr-only">কপি হয়েছে</span>}
          title="Copy link · লিংক কপি"
          className={cn(HALF, WIDE_ICON)}
          onCopied={copied("Link copied")}
          onCopyFailed={copyFailed}
        />
        <CopyButton
          value={() => buildClientDeliveryMessage(item.delivery, liveLink())}
          label={
            <span className="inline-flex items-center gap-2">
              <WhatsAppIcon className="hidden size-[1.2em] xl:block" />
              <span className="xl:sr-only">Message</span>
            </span>
          }
          copiedLabel={
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="hidden size-[1.2em] xl:block" />
              <span className="xl:sr-only">কপি হয়েছে</span>
            </span>
          }
          title="Copy ready-made Bangla WhatsApp message · হোয়াটসঅ্যাপ মেসেজ কপি"
          // The generic copy icon stays on phones; the wide layout shows WhatsApp's mark instead.
          className={cn(HALF, WIDE_ICON, "xl:[&>span:first-child]:hidden")}
          onCopied={copied("Bangla WhatsApp message copied")}
          onCopyFailed={copyFailed}
        />
        <ButtonLink
          href={`/admin/wishes/${item.id}`}
          variant="secondary"
          size="sm"
          leftIcon={<MessageSquareHeart />}
          title="Manage wishes and RSVPs · শুভেচ্ছা ও RSVP"
          className={cn("grow", WIDE_ICON)}
        >
          <span className="xl:sr-only">Wishes</span>
        </ButtonLink>
        <ButtonLink
          href={`/admin/edit/${item.id}`}
          variant="secondary"
          size="sm"
          leftIcon={<Pencil />}
          title="Edit invitation · সম্পাদনা"
          className={cn("grow", WIDE_ICON)}
        >
          <span className="xl:sr-only">Edit</span>
        </ButtonLink>
        <ButtonLink
          href={`/${item.slug}`}
          newTab
          prefetch={false}
          variant="secondary"
          size="sm"
          leftIcon={<ExternalLink />}
          title="Open live page · লাইভ পেজ দেখুন"
          className="w-11 grow-0 gap-0 px-0!"
        >
          <span className="sr-only">Open live page in a new tab</span>
        </ButtonLink>
        <IconButton
          aria-label={`Delete ${item.title}`}
          title="Delete · মুছে ফেলুন"
          variant="danger"
          icon={<Trash2 />}
          onClick={() => onDelete(item)}
        />
      </div>
    </li>
  );
}
