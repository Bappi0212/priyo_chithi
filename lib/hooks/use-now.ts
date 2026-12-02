"use client";

import { useSyncExternalStore } from "react";

type Listener = () => void;

interface Ticker {
  subscribe: (listener: Listener) => () => void;
  getSnapshot: () => number;
}

/** One shared interval per tick length, running only while something is subscribed. */
function createTicker(intervalMs: number): Ticker {
  const listeners = new Set<Listener>();
  let timer: ReturnType<typeof setInterval> | null = null;
  let current = 0;

  const tick = () => {
    current = Date.now();
    for (const listener of listeners) listener();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (timer === null) {
        current = Date.now();
        timer = setInterval(tick, intervalMs);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && timer !== null) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
    getSnapshot() {
      // First client read before any subscription has started the interval.
      if (current === 0) current = Date.now();
      return current;
    },
  };
}

const tickers = new Map<number, Ticker>();

function getTicker(intervalMs: number): Ticker {
  let ticker = tickers.get(intervalMs);
  if (!ticker) {
    ticker = createTicker(intervalMs);
    tickers.set(intervalMs, ticker);
  }
  return ticker;
}

const getServerSnapshot = () => null;

/**
 * The current time in epoch milliseconds, updated every `intervalMs`.
 *
 * Returns `null` on the server and during hydration, so prerendered HTML
 * never contains a timestamp (required by Cache Components) and there is no
 * hydration mismatch. Render a stable placeholder while it is `null`.
 */
export function useNow(intervalMs = 1000): number | null {
  const ticker = getTicker(intervalMs);
  return useSyncExternalStore(
    ticker.subscribe,
    ticker.getSnapshot,
    getServerSnapshot,
  );
}
