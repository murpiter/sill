import type { Spot } from "./layers";

/** How lit the evening of a call is, each 0..1: the two windows, lights running out along the wire and back, and the moon. */
export type Call = {
  mine: number;
  theirs: number;
  out: number;
  back: number;
  moon: number;
};

export const DARK: Call = { mine: 0, theirs: 0, out: 0, back: 0, moon: 0 };

type Pole = readonly [x: number, foot: number, tall: number];

/** The two poles, yours then theirs, in units of the height. */
export const POLES: readonly [Pole, Pole] = [[1.06, 0.857, 0.207], [1.41, 0.601, 0.141]];

/** Where a pole's crossarm holds the wire, just below its top. */
export const crossarm = ([x, foot, tall]: Pole): Spot => [x, foot - tall + 0.01];

/** Where the wire hangs from crossarm to crossarm, `p` 0..1 from your house to theirs. */
export function wireAt(p: number): Spot {
  const [[x0, y0], [x1, y1]] = POLES.map(crossarm) as [Spot, Spot];
  return [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p + 0.2 * p * (1 - p)];
}
