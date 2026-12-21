export const FEEDS = ["instagram", "youtube", "tiktok"] as const;
export type FeedId = (typeof FEEDS)[number];

export const isFeed = (v: unknown): v is FeedId => FEEDS.includes(v as FeedId);

export const FEED_HOSTS: Record<FeedId, string> = { instagram: "instagram.com", youtube: "youtube.com", tiktok: "tiktok.com" };

/** The feed a web address belongs to: https only, the site itself or its subdomains. */
export function feedOf(address: string): FeedId | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname;
  return FEEDS.find((f) => host === FEED_HOSTS[f] || host.endsWith(`.${FEED_HOSTS[f]}`)) ?? null;
}

/** What a person may say pulled them toward the feed, after a Wave. */
export const PULLS = ["bored", "tired", "lonely", "avoiding", "habit", "anxious"] as const;
export type Pull = (typeof PULLS)[number];

/** Small worlds to step into instead of the feed. */
export const WORLDS = ["warm-apple", "rain", "ink-tree", "stretch", "call", "walk"] as const;
export type WorldId = (typeof WORLDS)[number];

export const isWorld = (v: unknown): v is WorldId => WORLDS.includes(v as WorldId);

export type SillEvent =
  | { type: "attempt"; feed: FeedId; at: number }
  | { type: "changed_mind"; feed: FeedId; at: number }
  | { type: "opened_anyway"; feed: FeedId; at: number; passUntil: number }
  | { type: "wave_done"; at: number; pull?: Pull }
  | { type: "day_done"; at: number }
  | { type: "world_done"; world: WorldId; at: number };

/** Everything the app keeps about a person. `eraseAll` must remove all of it. */
export interface LocalStore {
  append(event: SillEvent): Promise<void>;
  list(since?: number): Promise<SillEvent[]>;
  getSceneHistory(): Promise<string[]>;
  setSceneHistory(ids: string[]): Promise<void>;
  eraseAll(): Promise<void>;
}
