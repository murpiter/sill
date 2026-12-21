import type { WorldId } from "@sill/core";
import { DARK, INDOORS, REST, season, shownAt, type Call, type Layer, type Pose, type Walk } from "@sill/scenes";
import ricePaper from "./art/rice-paper.jpg";
import sillRain from "./art/sill-rain.jpg";
import sillTea from "./art/sill-tea.jpg";
import rainSound from "./sound/rain.mp3";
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
  /** The living layers at a warmth from 0 (first step) to 1 (last), so the world warms as the steps go on; `before` are the layers shown until scene second `t`. */
  layers: (warmth: number, before: readonly Layer[], t: number) => Layer[];
  /** A looping recording the person can turn on; off until they do. */
  sound?: string;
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

/** The rain thins as the steps go on, until only a few drops fall. */
const rainLayers = (warmth: number): Layer[] => [
  { kind: "glow", at: [0.18, 0.57], radius: 0.16, color: [255, 180, 90], strength: 0.12 + warmth * 0.12 },
  { kind: "glow", at: [0.848, 0.365], radius: 0.014, color: [255, 200, 120], strength: 0.35 },
  { kind: "rain", area: [0.41, 0, 1, 0.58], count: Math.round(140 * (1 - 0.9 * warmth)), hole: [0.49, 0.52, 0.085, 0.17] },
  { kind: "ripples", area: [0.69, 0.6, 0.93, 0.67], count: Math.round(12 * (1 - 0.7 * warmth)) },
];

const rainSteps = [
  { title: "Find a window", text: "Sit or stand by a window. If it’s raining, open it a little. If not, the rain is here." },
  { title: "The farthest sound", text: "Listen for the sound furthest away: a car, the wind, someone’s steps. Just name it to yourself." },
  { title: "The nearest sound", text: "Now the one close by: your breath, the hum of the room, drops on the sill." },
  { title: "One drop", text: "Find one drop on the glass or in the garden, and follow it until it joins the others." },
  { title: "A long breath out", text: "Three times, breathe out for longer than you breathe in. The rain is almost over." },
] as const;

const treeSteps = [
  { title: "Paper and a pen", text: "Any sheet, anything that writes. A receipt from your pocket will do. It doesn’t have to be good." },
  { title: "The ground", text: "One slow line near the bottom. Draw it on an out-breath." },
  { title: "The trunk", text: "Up from the ground, without hurrying. Let it lean a little; trees do." },
  { title: "Branches", text: "Three, or five. Each one thinner than the last." },
  { title: "Leaves, or none", text: "Dots, blossoms, or bare branches, like the ones outside right now." },
  { title: "Sign it", text: "A small mark in the corner: a letter, a dot, a circle. Now it’s yours." },
] as const;

/** One more part of the tree with each step: nothing while you find a pen, the seal when you sign. */
const treeLayers = (warmth: number): Layer[] => [
  { kind: "inkTree", parts: Math.round(warmth * (treeSteps.length - 1)), season: season(new Date()) },
];

const stretchSteps = [
  { title: "Stand up", text: "Push your chair back. Feet hip-width apart, knees soft. Move gently: nothing should hurt." },
  { title: "Reach up", text: "Raise your arms and reach the top of your head toward the ceiling. Three slow breaths." },
  { title: "Lean left", text: "Arms up, lean gently to the left, like a stem in the wind. Three breaths." },
  { title: "Lean right", text: "Now the other way. Feel the whole side of you. Three breaths." },
  { title: "Shoulders", text: "Arms down. Five slow circles with your shoulders back, then five forward." },
  { title: "Fold and rise", text: "Slowly roll down, one vertebra at a time, and hang. Come up just as slowly." },
] as const;

const stretchPoses: readonly Pose[] = [
  REST,
  { ...REST, reach: 1 },
  { ...REST, reach: 1, lean: -1 },
  { ...REST, reach: 1, lean: 1 },
  { ...REST, reach: 0.3, flutter: 1 },
  { ...REST, fold: 1 },
];

type Moving = Extract<Layer, { start: number }>;

/** A layer that moves into each step's state from wherever it is on screen, starting from `rest`. */
const moving =
  <L extends Moving>(kind: L["kind"], rest: L["to"], states: readonly L["to"][]): World["layers"] =>
  (warmth, before, t) => {
    const current = before.find((l): l is L => l.kind === kind);
    const to = states[Math.round(warmth * (states.length - 1))] ?? rest;
    return [{ kind, from: current ? shownAt<L["to"]>(current, t) : rest, to, start: t } as L];
  };

/** The bamboo moves as you do. */
const stretchLayers = moving("bamboo", REST, stretchPoses);

const callSteps = [
  { title: "Someone you miss", text: "Think of someone you miss and haven’t talked to in a while. Not a call you should make: one you’d like to." },
  { title: "No reason needed", text: "“I was thinking of you” is enough. Say the first line to yourself." },
  { title: "Call", text: "Call, or leave a voice message if a call feels like too much right now. If no one picks up, that’s fine too: the thread is already out there." },
  { title: "Ask, and listen", text: "Ask one question and listen all the way to the end, without planning your answer." },
  { title: "A warm goodbye", text: "Say it was good to talk. Then put the phone face down and sit for a minute." },
] as const;

const callEvenings: readonly Call[] = [
  { ...DARK, mine: 0.6 },
  { ...DARK, mine: 1, out: 0.35 },
  { ...DARK, mine: 1, theirs: 0.8, out: 1 },
  { mine: 1, theirs: 1, out: 0.5, back: 1, moon: 0.3 },
  { mine: 1, theirs: 1, out: 0.3, back: 0.3, moon: 1 },
];

/** Your window lights first, then lights run along the wire to theirs and back. */
const callLayers = moving("call", DARK, callEvenings);

const walkSteps = [
  { title: "Shoes on", text: "Shoes, and a jacket if it’s cold. Leave the phone at home, or in a pocket on silent." },
  { title: "Out the door", text: "Close the door behind you. Three slow breaths of outside air." },
  { title: "Three things", text: "On the way, find something you can see, something you can hear, and something you can smell." },
  { title: "At the corner", text: "Stop at the corner. Look as far as the street lets you. There’s nothing to do here." },
  { title: "The way back", text: "Walk back a little slower than you came." },
] as const;

const walkStages: readonly Walk[] = [
  { ...INDOORS, door: 0.4 },
  { ...INDOORS, door: 1, out: 0.2 },
  { ...INDOORS, door: 1, out: 0.7 },
  { ...INDOORS, door: 1, out: 1, lamp: 1, birds: 0.4 },
  { door: 1, out: 1, lamp: 1, back: 1, birds: 1 },
];

/** Footprints go out to the corner, the lamp comes on, and they come home again. */
const walkLayers = moving("walk", INDOORS, walkStages);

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
  rain: {
    id: "rain",
    title: "Rain",
    takes: "about 5 minutes, by a window",
    seal: "radial-gradient(circle at 40% 35%, #9fb0bc, #2c3a44)",
    keepsake: "A glass drop now sits on your sill.",
    steps: rainSteps,
    painting: { image: sillRain, alt: "A crow in a red scarf on a windowsill beside a cup, listening to rain fall on a garden with a stone lantern", focus: 0.52 },
    layers: rainLayers,
    sound: rainSound,
  },
  "ink-tree": {
    id: "ink-tree",
    title: "A tree you draw",
    takes: "about 10 minutes, with paper and a pen",
    seal: "radial-gradient(circle at 40% 35%, #9aa67a, #34402a)",
    keepsake: "A small tree now grows on your sill.",
    steps: treeSteps,
    painting: { image: ricePaper, alt: "A tree drawn in ink on rice paper, one part at a time", focus: 0.85 },
    layers: treeLayers,
  },
  stretch: {
    id: "stretch",
    title: "Stretch",
    takes: "about 4 minutes, standing up",
    seal: "radial-gradient(circle at 40% 35%, #b5b98a, #4a5233)",
    keepsake: "A bamboo shoot now stands in a glass of water on your sill.",
    steps: stretchSteps,
    painting: { image: ricePaper, alt: "Bamboo in ink on rice paper, bending as you stretch", focus: 0.85 },
    layers: stretchLayers,
  },
  call: {
    id: "call",
    title: "Call a friend",
    takes: "about 10 minutes, with your phone",
    seal: "radial-gradient(circle at 40% 35%, #e0b072, #6b4424)",
    keepsake: "A paper crane now sits on your sill.",
    steps: callSteps,
    painting: { image: ricePaper, alt: "Two small ink houses joined by a wire, their windows lighting up one by one", focus: 0.85 },
    layers: callLayers,
  },
  walk: {
    id: "walk",
    title: "A walk to the corner",
    takes: "about 10 minutes, outside",
    seal: "radial-gradient(circle at 40% 35%, #c9a98a, #5a4636)",
    keepsake: "A leaf from the corner now rests on your sill.",
    steps: walkSteps,
    painting: { image: ricePaper, alt: "A street in ink from an open door to a corner lamp, with footprints along the path", focus: 0.85 },
    layers: walkLayers,
  },
};
