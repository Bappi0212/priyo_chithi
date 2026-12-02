"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/client/api";
import { normalizeWish } from "@/lib/invitation";
import type { GuestWish } from "@/lib/types";

/** How often a visible page looks for new wishes. */
export const WISH_POLL_MS = 30_000;

export interface UseWishesOptions {
  slug: string;
  /** Wishes rendered with the page, newest first. */
  initialWishes: GuestWish[];
  /** Fetch and poll only when `true` (live pages; never in the studio preview). */
  live: boolean;
}

export interface UseWishesResult {
  /** Newest first, unique by id. */
  wishes: GuestWish[];
  /** Put a just-submitted wish at the top. Decoy wishes (`id === "pending"`) are ignored. */
  addWish: (wish: GuestWish) => void;
  /** Id of the most recently added wish, for a gentle highlight. */
  highlightId: string | null;
}

function byNewest(a: GuestWish, b: GuestWish): number {
  return Date.parse(b.created_at) - Date.parse(a.created_at);
}

function mergeWishes(...lists: GuestWish[][]): GuestWish[] {
  const seen = new Map<string, GuestWish>();
  for (const list of lists) {
    for (const wish of list) {
      if (!seen.has(wish.id)) seen.set(wish.id, wish);
    }
  }
  return Array.from(seen.values()).sort(byNewest);
}

/**
 * Guest wishes for a public page: seeded from the server-rendered list, then
 * (live pages only) refreshed on mount, when the window regains focus and
 * every 30 seconds while the tab is visible. Results are merged by id so
 * polling never duplicates a card.
 */
export function useWishes({ slug, initialWishes, live }: UseWishesOptions): UseWishesResult {
  /** The latest server list (replaces `initialWishes` once fetched). */
  const [remote, setRemote] = useState<GuestWish[] | null>(null);
  const [added, setAdded] = useState<GuestWish[]>([]);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    if (!live || !slug) return;
    let controller: AbortController | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const refresh = async () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      const result = await apiFetch<{ wishes: unknown[] }>(
        `/api/wishes?slug=${encodeURIComponent(slug)}`,
        { signal: current.signal },
      );
      if (current.signal.aborted || !result.ok || !Array.isArray(result.data.wishes)) return;
      const wishes = result.data.wishes
        .map(normalizeWish)
        .filter((wish): wish is GuestWish => wish !== null);
      setRemote(wishes);
    };

    const start = () => {
      if (timer === null) timer = setInterval(() => void refresh(), WISH_POLL_MS);
    };
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refresh();
        start();
      } else {
        stop();
      }
    };
    const onFocus = () => void refresh();

    void refresh();
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);

    return () => {
      stop();
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, [live, slug]);

  const wishes = useMemo(
    () => mergeWishes(added, remote ?? initialWishes),
    [added, remote, initialWishes],
  );

  const addWish = useCallback((wish: GuestWish) => {
    if (wish.id === "pending") return;
    setAdded((list) => [wish, ...list.filter((item) => item.id !== wish.id)]);
    setHighlightId(wish.id);
  }, []);

  return { wishes, addWish, highlightId };
}
