export const FEEDS = ["instagram", "youtube", "tiktok"] as const;
export type FeedId = (typeof FEEDS)[number];

export const isFeed = (v: unknown): v is FeedId => FEEDS.includes(v as FeedId);

export type SillEvent =
  | { type: "attempt"; feed: FeedId; at: number }
  | { type: "changed_mind"; feed: FeedId; at: number }
  | { type: "opened_anyway"; feed: FeedId; at: number; passUntil: number }
  | { type: "wave_done"; at: number };

/** Everything the app keeps about a person. `eraseAll` must remove all of it. */
export interface LocalStore {
  append(event: SillEvent): Promise<void>;
  list(since?: number): Promise<SillEvent[]>;
  getSceneHistory(): Promise<string[]>;
  setSceneHistory(ids: string[]): Promise<void>;
  eraseAll(): Promise<void>;
}

export class MemoryStore implements LocalStore {
  private events: SillEvent[] = [];
  private history: string[] = [];

  async append(event: SillEvent) {
    this.events = [...this.events, event].sort((a, b) => a.at - b.at);
  }
  async list(since = 0) {
    return this.events.filter((e) => e.at >= since);
  }
  async getSceneHistory() {
    return [...this.history];
  }
  async setSceneHistory(ids: string[]) {
    this.history = [...ids];
  }
  async eraseAll() {
    this.events = [];
    this.history = [];
  }
}
