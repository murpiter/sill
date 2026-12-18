import type { Spot } from "./layers";

/** How the bamboo stands: `reach` 0..1 taller, `lean` -1..1 left to right, `flutter` 0..1 shaking leaves, `fold` 0..1 bowing over. */
export interface Pose {
  reach: number;
  lean: number;
  flutter: number;
  fold: number;
}

/** Seconds the bamboo takes to move into a new pose. */
export const POSE_SECONDS = 2.5;

export const REST: Pose = { reach: 0, lean: 0, flutter: 0, fold: 0 };

export interface Leaf {
  /** Angle from its stalk, in radians. */
  angle: number;
  length: number;
  ink: number;
  phase: number;
}

export interface Stalk {
  root: Spot;
  /** Leaves at each joint, from the ground up. */
  joints: Leaf[][];
  segment: number;
  width: number;
  phase: number;
}

const STALKS = [
  [1.015, 5, 0.058, 0.016],
  [1.105, 8, 0.068, 0.024],
  [1.225, 9, 0.07, 0.028],
  [1.335, 7, 0.062, 0.02],
] as const;

/** A small grove; its leaves are a little different for every sequence of `random`. The outer stalks keep their leaves inside the grove. */
export const grove = (random: () => number): Stalk[] =>
  STALKS.map(([x, joints, segment, width], n) => ({
    root: [x, 0.86],
    segment,
    width,
    phase: random() * 6,
    joints: Array.from({ length: joints }, (_, i) => {
      if (i < 2 || random() >= 0.5) return [];
      const coin = random() < 0.5 ? -1 : 1;
      const side = n === 0 ? 1 : n === STALKS.length - 1 ? -1 : coin;
      return Array.from({ length: 3 + Math.floor(random() * 3) }, (_, j) => ({
        angle: side * (0.9 + j * 0.35 + random() * 0.3),
        length: 0.045 + random() * 0.035,
        ink: 0.5 + random() * 0.4,
        phase: random() * 6,
      }));
    }),
  }));

/** The pose `p` of the way from `a` to `b`, eased so a change of step starts and ends softly. */
export function between(a: Pose, b: Pose, p: number): Pose {
  const k = Math.min(1, Math.max(0, p));
  const e = k * k * (3 - 2 * k);
  const mix = (key: keyof Pose) => a[key] + (b[key] - a[key]) * e;
  return { reach: mix("reach"), lean: mix("lean"), flutter: mix("flutter"), fold: mix("fold") };
}
