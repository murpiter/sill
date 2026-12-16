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

/** The feed address in a "proceed" message from the Threshold page, if it is one. */
export function proceedAddress(message: unknown): string | null {
  const to = (message as { proceed?: unknown } | null)?.proceed;
  return typeof to === "string" && feedOf(to) ? to : null;
}

export interface TabsState {
  /** The feed of each tab's current page. */
  where: Record<number, FeedId | null>;
  /** Tabs holding a prerendered feed that may be shown without a navigation. */
  prerendered: Record<number, FeedId>;
  /** Tabs the Threshold just let through. */
  letThrough: number[];
}

const empty = (): TabsState => ({ where: {}, prerendered: {}, letThrough: [] });

/**
 * Decides which tab changes need a check: only entering a feed, never moving inside the feed a tab is already in,
 * and never the navigation the Threshold itself started. Plain data, so it can be saved while the worker sleeps.
 */
export class Tabs {
  private s: TabsState;

  constructor(saved?: Partial<TabsState>) {
    this.s = { ...empty(), ...saved };
  }

  private entering(tabId: number, feed: FeedId | null) {
    return feed !== null && feed !== (this.s.where[tabId] ?? null);
  }

  beforeNavigate(tabId: number, address: string, prerender: boolean): boolean {
    const feed = feedOf(address);
    if (prerender) {
      if (feed) this.s.prerendered[tabId] = feed;
      return false;
    }
    const go = !this.s.letThrough.includes(tabId) && this.entering(tabId, feed);
    this.s.letThrough = this.s.letThrough.filter((id) => id !== tabId);
    this.s.where[tabId] = feed;
    return go;
  }

  /** An address change without a navigation: the only sign that a prerendered feed is shown. */
  updated(tabId: number, address: string): boolean {
    const feed = feedOf(address);
    if (!feed || this.s.prerendered[tabId] !== feed) return false;
    this.s.prerendered = Object.fromEntries(Object.entries(this.s.prerendered).filter(([id]) => Number(id) !== tabId));
    const entering = this.entering(tabId, feed);
    this.s.where[tabId] = feed;
    return entering;
  }

  /** A page is shown. True when it entered a feed no earlier event handled, such as after a server redirect. */
  committed(tabId: number, address: string): boolean {
    const feed = feedOf(address);
    const go = this.entering(tabId, feed);
    this.s.where[tabId] = feed;
    this.s.prerendered = Object.fromEntries(Object.entries(this.s.prerendered).filter(([id]) => Number(id) !== tabId));
    if (!feed) this.s.letThrough = this.s.letThrough.filter((id) => id !== tabId);
    return go;
  }

  letThrough(tabId: number) {
    this.s.letThrough = [...this.s.letThrough, tabId];
  }

  forget(tabId: number) {
    const keep = <T,>(r: Record<number, T>) => Object.fromEntries(Object.entries(r).filter(([id]) => Number(id) !== tabId));
    this.s = { where: keep(this.s.where), prerendered: keep(this.s.prerendered), letThrough: this.s.letThrough.filter((id) => id !== tabId) };
  }

  snapshot(): TabsState {
    return structuredClone(this.s);
  }
}
