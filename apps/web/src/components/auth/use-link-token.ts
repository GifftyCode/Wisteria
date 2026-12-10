"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/** The token from an emailed link: undefined while loading, empty if the link has none. */
export function useLinkToken() {
  return useSyncExternalStore<string | undefined>(
    subscribe,
    () => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "",
    () => undefined,
  );
}
