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

/**
 * Remembers which feed each tab is in, so only entering a feed is checked: moving around inside it is not,
 * and a tab the Threshold just let through is not sent back.
 */
export class Tabs {
  private feeds = new Map<number, FeedId | null>();

  /** Whether arriving at `address` in this tab needs a check, recording where the tab now is. */
  entering(tabId: number, address: string): boolean {
    const feed = feedOf(address);
    const before = this.feeds.get(tabId) ?? null;
    this.feeds.set(tabId, feed);
    return feed !== null && feed !== before;
  }

  /** Lets the tab into the feed of `address` without another check. */
  letThrough(tabId: number, address: string) {
    this.feeds.set(tabId, feedOf(address));
  }

  forget(tabId: number) {
    this.feeds.delete(tabId);
  }
}
