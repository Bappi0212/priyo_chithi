"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * `false` on the server and during hydration, `true` afterwards.
 *
 * Use this instead of the `useEffect(() => setMounted(true), [])` pattern —
 * that pattern is rejected by the `react-hooks/set-state-in-effect` lint rule
 * and causes an extra render pass.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
