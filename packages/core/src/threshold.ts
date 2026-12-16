import type { FeedId, SillEvent } from "./events";
import type { Settings } from "./settings";

const MIN = 60_000;

export type Decision =
  | { action: "allow"; passUntil: number }
  | { action: "pause"; seconds: number; offerWave: boolean };

/** Events needed by `decide`, so callers can read only a recent slice of the store. */
export const lookbackStart = (now: number, s: Settings) =>
  now - Math.max(s.waveWindowMinutes, s.passMinutes) * MIN;

/** `all` must not include the current attempt; events from the future (clock moved back) are ignored. */
export function decide(all: readonly SillEvent[], feed: FeedId, now: number, s: Settings): Decision {
  const events = all.filter((e) => e.at <= now);
  const pass = events.findLast((e) => e.type === "opened_anyway" && e.feed === feed);
  if (pass?.type === "opened_anyway" && pass.passUntil > now) {
    return { action: "allow", passUntil: pass.passUntil };
  }

  const lastWave = events.findLast((e) => e.type === "wave_done")?.at ?? -Infinity;
  const since = Math.max(now - s.waveWindowMinutes * MIN, lastWave);
  const attempts = events.filter((e) => e.type === "attempt" && e.at > since).length + 1;

  return { action: "pause", seconds: s.pauseSeconds, offerWave: attempts >= s.waveTriggerAttempts };
}

export const passUntil = (now: number, s: Settings) => now + s.passMinutes * MIN;
