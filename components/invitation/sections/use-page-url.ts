"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getLocation = () => window.location.href.split("#")[0];
const getServerLocation = () => "";

/** `pageUrl` when known, else the current address once hydrated (`""` before). */
export function usePageUrl(pageUrl: string): string {
  const location = useSyncExternalStore(subscribe, getLocation, getServerLocation);
  return pageUrl.trim() || location;
}
