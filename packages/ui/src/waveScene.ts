import seaCrowPier from "./art/sea-crow-pier.jpg";
import type { Scene } from "./scenes";

export const WAVE_SCENE: Scene = {
  id: "sea-crow-pier",
  kind: "window",
  image: seaCrowPier,
  focus: 0.18,
  alt: "A crow in a red scarf at the end of a wooden pier, watching waves under the moon",
  line: "",
  after: "",
  layers: [
    { kind: "glow", at: [0.067, 0.28], radius: 0.05, color: [255, 190, 110], strength: 0.3 },
    { kind: "glints", area: [0.55, 0.42, 0.75, 0.85], count: 30 },
    { kind: "breath", low: 0.86, high: 0.66 },
  ],
};
