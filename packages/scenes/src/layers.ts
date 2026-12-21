import type { Pose } from "./bamboo";
import type { Call } from "./call";
import type { Move } from "./motion";
import type { Walk } from "./walk";
import type { Season, TimeOfDay } from "./time";

/** Coordinates are fractions of the painting: 0..1 on both axes. */
export type Point = readonly [x: number, y: number];
/** A position in units of the painting's height; a 16:9 painting is 16/9 wide. */
export type Spot = readonly [x: number, y: number];
export type Area = readonly [x0: number, y0: number, x1: number, y1: number];
export type Rgb = readonly [r: number, g: number, b: number];
/** Radii are fractions of the width and the height. */
export type Ellipse = readonly [cx: number, cy: number, rx: number, ry: number];

export type Layer =
  | { kind: "snow"; count: number }
  | { kind: "steam"; at: Point; strength?: number }
  | { kind: "glow"; at: Point; radius: number; color: Rgb; strength: number }
  | { kind: "mist"; rows: readonly number[] }
  | { kind: "glints"; area: Area; count: number }
  | { kind: "fireflies"; area: Area; count: number }
  /** A band of foam that rises with each in-breath between two heights of the painting. */
  | { kind: "breath"; low: number; high: number }
  /** Falling streaks inside an area, except where something sits in front of it. */
  | { kind: "rain"; area: Area; count: number; hole?: Ellipse }
  /** Rings spreading on water inside an area. */
  | { kind: "ripples"; area: Area; count: number }
  /** A tree drawn in ink part by part on a 16:9 painting: ground, trunk, branches, buds, then a seal. The newest part is drawn as you watch. */
  | { kind: "inkTree"; parts: number; season: Season }
  /** Bamboo in ink on a 16:9 painting, moving from one pose to the next and swaying with the breath. */
  | ({ kind: "bamboo" } & Move<Pose>)
  /** Two ink houses joined by a wire: windows light up, and lights run along the wire between them. */
  | ({ kind: "call" } & Move<Call>)
  /** A street from your door to a corner lamp: footprints go out along the path and come back. */
  | ({ kind: "walk" } & Move<Walk>);

export interface Flake {
  x: number;
  y: number;
  size: number;
  phase: number;
}

const FALL = 0.03;
/** Horizontal sway of a flake, as a fraction of the width. */
export const SWAY = 0.01;

export const makeFlakes = (count: number, random: () => number): Flake[] =>
  Array.from({ length: count }, () => ({ x: random(), y: random(), size: 0.4 + random() * 0.6, phase: random() * 6 }));

/** Moves flakes in place; larger flakes fall faster, and a flake leaving the bottom re-enters at the top. */
export function stepFlakes(flakes: Flake[], dt: number, random: () => number) {
  for (const f of flakes) {
    f.y += FALL * f.size * dt;
    if (f.y > 1) {
      f.y -= 1;
      f.x = random();
    }
  }
}

export interface Drop {
  x: number;
  y: number;
  speed: number;
}

/** Drops in coordinates relative to their area: 0..1 on both axes. */
export const makeDrops = (count: number, random: () => number): Drop[] =>
  Array.from({ length: count }, () => ({ x: random(), y: random(), speed: 0.8 + random() * 0.6 }));

/** Moves drops in place; a drop leaving the bottom re-enters at the top. */
export function stepDrops(drops: Drop[], dt: number, random: () => number) {
  for (const d of drops) {
    d.y += d.speed * dt;
    if (d.y > 1) {
      d.y %= 1;
      d.x = random();
    }
  }
}

/** A repeatable random sequence in [0, 1) (mulberry32), so a stage rebuilt with the same seed starts from the same layout. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const BREATH_SECONDS = 10;

/** 0 at the bottom of an out-breath, 1 at the top of an in-breath. */
export const breathPhase = (t: number) => (1 - Math.cos((t / BREATH_SECONDS) * Math.PI * 2)) / 2;

/** Whether the breath is rising at `t`. */
export const breathingIn = (t: number) => (t % BREATH_SECONDS) < BREATH_SECONDS / 2;

/** Candle-like brightness in [0.5, 1]. */
export const flicker = (t: number, seed: number) =>
  0.75 + 0.15 * Math.sin(t * 2.1 + seed) + 0.1 * Math.sin(t * 5.3 + seed * 3);

/** Overall light over the painting for the time of day; alpha 0 means none. */
export const LIGHT: Record<TimeOfDay, readonly [...Rgb, number]> = {
  dawn: [255, 196, 170, 0.08],
  day: [255, 255, 255, 0],
  dusk: [255, 170, 90, 0.1],
  night: [40, 60, 110, 0.18],
};
