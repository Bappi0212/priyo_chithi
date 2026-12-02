"use client";

import { motion } from "framer-motion";
import { ChevronDown, MessageCircleHeart } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { formatBnDateFromIso, formatBnRelative, toBnDigits } from "@/lib/bn";
import { useNow } from "@/lib/hooks/use-now";
import type { GuestWish } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EASE_LUXE, usePrefersReducedMotion } from "./reveal";
import { getInitial } from "./utils";

export interface WishListProps {
  /** Newest first. */
  wishes: GuestWish[];
  /** Show the attendance chip (RSVP pages). */
  showAttendance?: boolean;
  /** Id of a just-added wish to highlight. */
  highlightId?: string | null;
  /** Cards shown before "আরও দেখুন" (default 8). */
  pageSize?: number;
  emptyTitle?: string;
  emptyText?: string;
  className?: string;
}

function AttendanceChip({ wish }: { wish: GuestWish }) {
  if (wish.attending === "yes") {
    const count = Math.max(1, wish.guest_count);
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-inv-primary/10 px-2.5 py-0.5 text-[15px] leading-[1.6] font-medium text-inv-primary">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-inv-primary" />
        আসছেন · {toBnDigits(count)} জন
      </span>
    );
  }
  if (wish.attending === "no") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-inv-line px-2.5 py-0.5 text-[15px] leading-[1.6] text-inv-muted">
        আসতে পারছেন না
      </span>
    );
  }
  return null;
}

function WishCard({
  wish,
  showAttendance,
  highlighted,
  nowMs,
  reduced,
}: {
  wish: GuestWish;
  showAttendance: boolean;
  highlighted: boolean;
  nowMs: number | null;
  reduced: boolean;
}) {
  const name = wish.name.trim() || "একজন শুভাকাঙ্ক্ষী";
  const message = wish.message.trim();
  const when =
    nowMs !== null ? formatBnRelative(wish.created_at, nowMs) : formatBnDateFromIso(wish.created_at);

  return (
    <motion.article
      className="relative flex h-full flex-col rounded-[1.5rem] border border-inv-line bg-inv-surface px-5 pt-5 pb-4 shadow-[0_16px_34px_-30px_color-mix(in_oklab,var(--inv-primary-deep)_50%,transparent)]"
      initial={highlighted && !reduced ? { opacity: 0, y: -14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE_LUXE }}
    >
      {highlighted ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[1.5rem] shadow-[0_0_0_2px_var(--inv-accent),0_0_0_7px_color-mix(in_oklab,var(--inv-accent)_18%,transparent)]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.6, delay: 3.2, ease: "easeOut" }}
        />
      ) : null}
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-inv-accent-soft/30 font-serif text-lg leading-[1.4] font-semibold text-inv-primary"
        >
          {getInitial(name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg leading-[1.55] font-semibold break-words text-inv-ink">{name}</h3>
          {showAttendance && wish.attending !== "unspecified" ? (
            <div className="mt-1">
              <AttendanceChip wish={wish} />
            </div>
          ) : null}
        </div>
      </header>
      {message ? (
        <p className="relative mt-3 flex-1 text-base leading-[1.85] break-words whitespace-pre-line text-inv-ink">
          <span aria-hidden="true" className="me-1 font-display text-2xl leading-none text-inv-accent">
            “
          </span>
          {message}
        </p>
      ) : (
        <div className="flex-1" />
      )}
      {when ? (
        <p className="mt-3 text-end text-[15px] leading-[1.6] text-inv-muted">
          <time dateTime={wish.created_at}>{when}</time>
        </p>
      ) : null}
    </motion.article>
  );
}

/** Guest wish cards, newest first, with a count line, paging and an inviting empty state. */
export function WishList({
  wishes,
  showAttendance = false,
  highlightId = null,
  pageSize = 8,
  emptyTitle = "প্রথম শুভেচ্ছাটি আপনার হোক",
  emptyText = "আপনার ছোট্ট একটি বার্তাই এই পাতায় আনন্দের প্রথম আলো জ্বালাবে।",
  className,
}: WishListProps) {
  const [visible, setVisible] = useState(pageSize);
  const nowMs = useNow(60_000);
  const reduced = usePrefersReducedMotion();

  if (wishes.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center rounded-[1.75rem] border border-dashed border-inv-line px-6 py-10 text-center",
          className,
        )}
      >
        <span className="grid size-16 place-items-center rounded-full bg-inv-accent-soft/25 text-inv-accent">
          <MessageCircleHeart aria-hidden="true" className="size-7" strokeWidth={1.5} />
        </span>
        <p className="mt-4 font-serif text-xl leading-[1.6] font-semibold text-inv-ink">{emptyTitle}</p>
        <p className="mt-1.5 max-w-xs text-base leading-[1.8] text-inv-muted">{emptyText}</p>
      </div>
    );
  }

  const shown = wishes.slice(0, Math.max(visible, pageSize));
  const remaining = wishes.length - shown.length;

  return (
    <div className={cn("flex flex-col", className)}>
      <p className="mb-4 flex items-center justify-center gap-3 text-center text-[15px] leading-[1.7] text-inv-muted">
        <span aria-hidden="true" className="h-px w-8 bg-inv-line" />
        <span>
          <span className="font-semibold text-inv-ink">{toBnDigits(wishes.length)} জন</span> শুভেচ্ছা জানিয়েছেন
        </span>
        <span aria-hidden="true" className="h-px w-8 bg-inv-line" />
      </p>
      <ul className="grid gap-3.5 md:grid-cols-2">
        {shown.map((wish) => (
          <li key={wish.id} className="min-w-0">
            <WishCard
              wish={wish}
              showAttendance={showAttendance}
              highlighted={wish.id === highlightId}
              nowMs={nowMs}
              reduced={reduced}
            />
          </li>
        ))}
      </ul>
      {remaining > 0 ? (
        <div className="mt-5 flex justify-center">
          <Button
            tone="inv"
            variant="secondary"
            size="sm"
            rightIcon={<ChevronDown />}
            onClick={() => setVisible(shown.length + pageSize)}
          >
            আরও দেখুন ({toBnDigits(remaining)})
          </Button>
        </div>
      ) : null}
    </div>
  );
}
