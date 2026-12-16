import { DEFAULT_SETTINGS, decide, feedOf, type SillEvent } from "@sill/core";

/** Where to send a top-level navigation: the Threshold page, or nowhere when it is not a feed or a pass is open. */
export function thresholdFor(address: string, events: readonly SillEvent[], now: number, page: string): string | null {
  const feed = feedOf(address);
  if (!feed || decide(events, feed, now, DEFAULT_SETTINGS).action === "allow") return null;
  return `${page}?to=${encodeURIComponent(address)}`;
}
