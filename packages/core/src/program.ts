import type { SillEvent } from "./events";

export const PROGRAM_DAYS = 30;

const localDate = (at: number) => new Date(at).toDateString();

export interface ProgramState {
  /** Today's day, 1..30: the one just done, or the one to do next. Missed calendar days never set it back. */
  day: number;
  done: number;
  doneToday: boolean;
  finished: boolean;
}

/** Progress counts dates with a day done, not days passed: no streaks, nothing lost for a gap. */
export function programState(events: readonly SillEvent[], now: number): ProgramState {
  const dates = new Set(events.filter((e) => e.type === "day_done" && e.at <= now).map((e) => localDate(e.at)));
  const done = Math.min(dates.size, PROGRAM_DAYS);
  const doneToday = dates.has(localDate(now));
  return { day: doneToday ? done : Math.min(done + 1, PROGRAM_DAYS), done, doneToday, finished: done >= PROGRAM_DAYS };
}
