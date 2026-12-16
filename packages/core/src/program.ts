import type { Pull, SillEvent } from "./events";

export const PROGRAM_DAYS = 30;

const localDate = (at: number) => new Date(at).toDateString();

export interface ProgramState {
  /** The day to do next, 1..30; missed calendar days never set it back. */
  day: number;
  doneToday: boolean;
  finished: boolean;
}

/** Progress counts days done, not days passed: no streaks, nothing lost for a gap. One day per calendar date. */
export function programState(events: readonly SillEvent[], now: number): ProgramState {
  const done = events.filter((e) => e.type === "day_done" && e.at <= now);
  const days = new Set(done.map((e) => (e.type === "day_done" ? e.day : 0)));
  const doneToday = done.some((e) => localDate(e.at) === localDate(now));
  return { day: Math.min(days.size + 1, PROGRAM_DAYS), doneToday, finished: days.size >= PROGRAM_DAYS };
}

/** How often each pull was named after a Wave, most frequent first. */
export function pullCounts(events: readonly SillEvent[]): [Pull, number][] {
  const counts = new Map<Pull, number>();
  for (const e of events) if (e.type === "wave_done" && e.pull) counts.set(e.pull, (counts.get(e.pull) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}
