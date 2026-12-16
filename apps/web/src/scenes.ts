import type { SceneMeta } from "@sill/scenes";

export interface Scene extends SceneMeta {
  image: string;
  alt: string;
  line: string;
  after: string;
}

export const SCENES: readonly [Scene, ...Scene[]] = [
  {
    id: "crow-snow-window",
    kind: "window",
    seasons: ["winter"],
    image: "/art/crow-window.jpg",
    alt: "A round crow in a red scarf on a snowy branch outside a warm window",
    line: "The feed will still be there. The snow won’t fall like this again.",
    after: "Good choice. The crow nods and settles back on its branch.",
  },
  {
    id: "drop-tea-sill",
    kind: "ritual",
    image: "/art/sill-tea.jpg",
    alt: "A little ink spirit on a windowsill beside steaming tea and a red apple",
    line: "Tea is still warm. Want to hold the cup for a moment?",
    after: "Good choice. The cup is yours as long as you like.",
  },
  {
    id: "stream-lantern",
    kind: "story",
    image: "/art/stream.jpg",
    alt: "A quiet misty stream with a small lantern glowing on a mossy stone",
    line: "Somewhere a stream keeps going without anyone watching it.",
    after: "Good choice. The lantern keeps glowing.",
  },
];
