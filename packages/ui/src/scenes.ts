import type { Layer, SceneMeta } from "@sill/scenes";
import crowWindow from "./art/crow-window.jpg";
import sillTea from "./art/sill-tea.jpg";
import stream from "./art/stream.jpg";

export interface Scene extends SceneMeta {
  image: string;
  alt: string;
  line: string;
  after: string;
  layers: readonly Layer[];
  /** Which part of the painting stays in view when it is cropped, 0 left to 1 right. */
  focus?: number;
}

/** What a canvas needs to paint a scene. */
export type Painting = Pick<Scene, "image" | "alt" | "layers" | "focus">;

export const SCENES: readonly [Scene, ...Scene[]] = [
  {
    id: "crow-snow-window",
    kind: "window",
    seasons: ["winter"],
    image: crowWindow,
    alt: "A round crow in a red scarf on a snowy branch outside a warm window",
    line: "The feed will still be there. The snow won’t fall like this again.",
    after: "Good choice. The crow nods and settles back on its branch.",
    layers: [
      { kind: "glow", at: [0.76, 0.38], radius: 0.32, color: [255, 190, 110], strength: 0.16 },
      { kind: "glow", at: [0.75, 0.31], radius: 0.08, color: [255, 210, 140], strength: 0.22 },
      { kind: "snow", count: 140 },
    ],
  },
  {
    id: "drop-tea-sill",
    kind: "ritual",
    image: sillTea,
    alt: "A little ink spirit on a windowsill beside steaming tea and a red apple",
    line: "Tea is still warm. Want to hold the cup for a moment?",
    after: "Good choice. The cup is yours as long as you like.",
    layers: [
      { kind: "glow", at: [0.08, 0.52], radius: 0.2, color: [255, 180, 90], strength: 0.2 },
      { kind: "glow", at: [0.715, 0.47], radius: 0.012, color: [255, 200, 120], strength: 0.35 },
      { kind: "glow", at: [0.84, 0.46], radius: 0.012, color: [255, 200, 120], strength: 0.35 },
      { kind: "steam", at: [0.655, 0.66] },
    ],
  },
  {
    id: "stream-lantern",
    kind: "story",
    image: stream,
    alt: "A quiet misty stream with a small lantern glowing on a mossy stone",
    line: "Somewhere a stream keeps going without anyone watching it.",
    after: "Good choice. The lantern keeps glowing.",
    layers: [
      { kind: "mist", rows: [0.36, 0.46, 0.56] },
      { kind: "glints", area: [0.62, 0.62, 0.98, 0.98], count: 40 },
      { kind: "glow", at: [0.163, 0.67], radius: 0.07, color: [255, 190, 100], strength: 0.3 },
      { kind: "fireflies", area: [0.05, 0.3, 0.95, 0.8], count: 14 },
    ],
  },
];
