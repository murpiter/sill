import type { Season, TimeOfDay } from "./time";

export type SceneKind = "window" | "story" | "ritual";

export interface SceneMeta {
  id: string;
  kind: SceneKind;
  /** Empty or missing means any. */
  times?: readonly TimeOfDay[];
  seasons?: readonly Season[];
}

export interface PickContext {
  time: TimeOfDay;
  season: Season;
  /** Shown scene ids, newest last. */
  history: readonly string[];
  random: () => number;
}

const KINDS: readonly SceneKind[] = ["window", "story", "ritual"];

const fits = (s: SceneMeta, c: PickContext) =>
  (!s.times?.length || s.times.includes(c.time)) && (!s.seasons?.length || s.seasons.includes(c.season));

/** Rotate kinds, prefer scenes that fit the hour and season, avoid recent repeats. */
export function pickScene<T extends SceneMeta>(catalog: readonly T[], c: PickContext, avoidLast = 6): T | null {
  const last = c.history.at(-1);
  const lastKind = catalog.find((s) => s.id === last)?.kind;
  const start = lastKind ? (KINDS.indexOf(lastKind) + 1) % KINDS.length : Math.floor(c.random() * KINDS.length);
  const recent = new Set(c.history.slice(-avoidLast));

  for (const kind of [...KINDS.slice(start), ...KINDS.slice(0, start)]) {
    const fresh = catalog.filter((s) => s.kind === kind && !recent.has(s.id));
    for (const pool of [fresh.filter((s) => fits(s, c)), fresh]) {
      const pick = pool[Math.floor(c.random() * pool.length)];
      if (pick) return pick;
    }
  }

  const lastSeen = (s: T) => c.history.lastIndexOf(s.id);
  return [...catalog].sort((a, b) => lastSeen(a) - lastSeen(b))[0] ?? null;
}
