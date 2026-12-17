import type { WorldId } from "@sill/core";
import type { Layer } from "@sill/scenes";
import sillTea from "./art/sill-tea.jpg";
import type { Painting } from "./scenes";

interface Step {
  title: string;
  text: string;
}

export interface World {
  id: WorldId;
  title: string;
  /** How long it takes, as shown on the choice. */
  takes: string;
  /** The world's colour, as a CSS background for its round seal. */
  seal: string;
  /** What it leaves on the sill, said at the end. */
  keepsake: string;
  steps: readonly [Step, ...Step[]];
  painting: Omit<Painting, "layers">;
  /** The living layers at a warmth from 0 (first step) to 1 (last): the world warms as the steps go on. */
  layers: (warmth: number) => Layer[];
}

const teaLayers = (warmth: number): Layer[] => [
  { kind: "glow", at: [0.08, 0.52], radius: 0.2, color: [255, 180, 90], strength: 0.2 + warmth * 0.15 },
  { kind: "glow", at: [0.715, 0.47], radius: 0.012, color: [255, 200, 120], strength: 0.35 },
  { kind: "glow", at: [0.84, 0.46], radius: 0.012, color: [255, 200, 120], strength: 0.35 },
  { kind: "steam", at: [0.655, 0.66], strength: 0.6 + warmth * 1.2 },
];

const warmAppleSteps = [
  { title: "One apple", text: "Wash it and cut it into slices; take out the core. Keep the peel: that’s where the colour and the smell are." },
  { title: "Into a small pot", text: "The slices and two cups of water. If you have them: a cinnamon stick, a strip of lemon peel, a pinch of tea. No stove? Pour boiling water over the slices in a mug and cover it with a saucer." },
  { title: "A quiet flame", text: "Once it boils, turn the heat down and keep your face away from the steam. Let it simmer for 8–10 minutes. Listen to it, and look out of the window." },
  { title: "Press", text: "Press the slices with a spoon so they give up their taste. Strain into a mug, or leave a couple of slices in." },
  { title: "Wait", text: "Blow on it and let it cool until the mug feels good in your hands. Drink slowly." },
] as const;

export const WORLDS_BY_ID: Record<WorldId, World> = {
  "warm-apple": {
    id: "warm-apple",
    title: "Warm apple",
    takes: "about 15 minutes, in the kitchen",
    seal: "radial-gradient(circle at 38% 35%, #c47a5e, #6e2e24)",
    keepsake: "An apple now sits on your sill.",
    steps: warmAppleSteps,
    painting: { image: sillTea, alt: "A little ink spirit on a windowsill beside steaming tea and a red apple", focus: 0.6 },
    layers: teaLayers,
  },
};
