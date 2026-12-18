/** Seconds a living layer takes to move into a step's new state. */
export const MOVE_SECONDS = 2.5;

/** A move from one state to the next, begun at scene second `start`. */
export interface Move<T> {
  from: T;
  to: T;
  start: number;
}

/** The state `p` of the way from `a` to `b`, eased so a change of step starts and ends softly. */
export function between<T extends Record<string, number>>(a: T, b: T, p: number): T {
  const k = Math.min(1, Math.max(0, p));
  const e = k * k * (3 - 2 * k);
  return Object.fromEntries(Object.entries(a).map(([key, v]) => [key, v + ((b[key] ?? v) - v) * e])) as T;
}

/** Where a move is at scene second `t`. */
export const shownAt = <T extends Record<string, number>>(m: Move<T>, t: number): T => between(m.from, m.to, (t - m.start) / MOVE_SECONDS);
