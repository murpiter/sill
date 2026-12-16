import { DEFAULT_SETTINGS, decide, feedOf, type FeedId, type SillEvent } from "@sill/core";

/** Where to send a tab: the Threshold page, or nowhere when it is not a feed or a pass is open. */
export function thresholdFor(address: string, events: readonly SillEvent[], now: number, page: string): string | null {
  const feed = feedOf(address);
  if (!feed || decide(events, feed, now, DEFAULT_SETTINGS).action === "allow") return null;
  return `${page}?to=${encodeURIComponent(address)}`;
}

/** The feed address a Threshold page was opened for; anything else is refused. */
export function returnAddress(search: string): { to: string; feed: FeedId } | null {
  const to = new URLSearchParams(search).get("to") ?? "";
  const feed = feedOf(to);
  return feed ? { to, feed } : null;
}

export type Where = Record<number, FeedId | null>;

/**
 * The feed each tab's current page belongs to, so that only entering a feed is checked
 * and moving around inside the feed a tab is already in is not.
 */
export class Tabs {
  private where: Map<number, FeedId | null>;

  constructor(saved: Where = {}) {
    this.where = new Map(Object.entries(saved).map(([id, feed]) => [Number(id), feed]));
  }

  entering(tabId: number, address: string): boolean {
    const feed = feedOf(address);
    return feed !== null && feed !== (this.where.get(tabId) ?? null);
  }

  committed(tabId: number, address: string) {
    this.where.set(tabId, feedOf(address));
  }

  forget(tabId: number) {
    this.where.delete(tabId);
  }

  snapshot(): Where {
    return Object.fromEntries(this.where);
  }
}
