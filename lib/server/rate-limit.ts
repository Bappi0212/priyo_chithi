import "server-only";

/**
 * In-memory sliding-window rate limiter.
 *
 * State lives on `globalThis`, so dev-mode module reloads keep counting. It is
 * per server instance: a best-effort brake against floods and password
 * guessing, not a distributed quota.
 */

export interface RateRule {
  /** Maximum hits allowed inside the window. */
  limit: number;
  windowMs: number;
}

export interface RateDecision {
  allowed: boolean;
  /** Whole seconds until another hit would be allowed (0 when allowed). */
  retryAfterSeconds: number;
}

type Store = Map<string, number[]>;

const globalStore = globalThis as typeof globalThis & {
  __priyoChithiRateLimits?: Map<string, Store>;
};

function getStore(name: string): Store {
  const all = (globalStore.__priyoChithiRateLimits ??= new Map());
  let store = all.get(name);
  if (!store) {
    store = new Map();
    all.set(name, store);
  }
  return store;
}

export interface RateLimiter {
  /** Records a hit for `key` unless a rule is already exhausted. */
  consume(key: string, nowMs?: number): RateDecision;
  /** Forgets every hit of `key` (e.g. after a successful login). */
  reset(key: string): void;
}

export function createRateLimiter(name: string, rules: readonly RateRule[]): RateLimiter {
  const longestWindow = Math.max(...rules.map((rule) => rule.windowMs));

  function prune(store: Store, nowMs: number): void {
    if (store.size < 500) return;
    for (const [key, hits] of store) {
      if (hits.length === 0 || nowMs - hits[hits.length - 1] > longestWindow) {
        store.delete(key);
      }
    }
  }

  return {
    consume(key, nowMs = Date.now()) {
      const store = getStore(name);
      prune(store, nowMs);
      const hits = (store.get(key) ?? []).filter((at) => nowMs - at < longestWindow);

      let retryAfterMs = 0;
      for (const rule of rules) {
        const inWindow = hits.filter((at) => nowMs - at < rule.windowMs);
        if (inWindow.length >= rule.limit) {
          const oldestCounted = inWindow[inWindow.length - rule.limit];
          retryAfterMs = Math.max(retryAfterMs, oldestCounted + rule.windowMs - nowMs);
        }
      }
      if (retryAfterMs > 0) {
        store.set(key, hits);
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
      }

      hits.push(nowMs);
      store.set(key, hits);
      return { allowed: true, retryAfterSeconds: 0 };
    },
    reset(key) {
      getStore(name).delete(key);
    },
  };
}
