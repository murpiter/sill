import { describe, expect, it } from "vitest";
import { breathPhase, breathingIn, createStage, flicker, makeDrops, makeFlakes, pickScene, season, seeded, stepDrops, stepFlakes, timeOfDay, type Layer, type SceneMeta } from "./index";

const cat: SceneMeta[] = [
  { id: "summer-rain", kind: "window", seasons: ["summer"] },
  { id: "snow-crow", kind: "window", seasons: ["winter"] },
  { id: "fox-tea", kind: "story" },
  { id: "morning-steam", kind: "ritual", times: ["dawn"] },
  { id: "warm-apple", kind: "ritual", times: ["dusk", "night"] },
];
const ctx = { time: "dusk" as const, season: "winter" as const, random: () => 0 };
const at = (h: number) => timeOfDay(new Date(2026, 11, 16, h));

describe("time", () => {
  it("splits the day at 5, 9, 17 and 21", () => {
    expect([at(4), at(5), at(8), at(9), at(16), at(17), at(20), at(21)]).toEqual(
      ["night", "dawn", "dawn", "day", "day", "dusk", "dusk", "night"],
    );
  });
  it("flips seasons for the southern hemisphere", () => {
    expect(season(new Date(2026, 11, 16))).toBe("winter");
    expect(season(new Date(2026, 11, 16), true)).toBe("summer");
  });
});

describe("pickScene", () => {
  it("rotates the kind after the last scene", () => {
    expect(pickScene(cat, { ...ctx, history: ["snow-crow"] })?.id).toBe("fox-tea");
    expect(pickScene(cat, { ...ctx, history: ["fox-tea"] })?.id).toBe("warm-apple");
  });
  it("prefers scenes that fit the season", () => {
    expect(pickScene(cat, { ...ctx, history: ["warm-apple"] })?.id).toBe("snow-crow");
  });
  it("ignores unknown ids in history", () => {
    expect(pickScene(cat, { ...ctx, history: ["gone"] })).not.toBeNull();
  });
  it("keeps rotating and fitting when the catalog is smaller than the avoid window", () => {
    const small = cat.filter((s) => s.id !== "summer-rain" && s.id !== "morning-steam");
    let history: string[] = [];
    for (let i = 0; i < 6; i++) history = [...history, pickScene(small, { ...ctx, history })?.id ?? ""];
    expect(history).toEqual(["snow-crow", "fox-tea", "warm-apple", "snow-crow", "fox-tea", "warm-apple"]);
    expect(pickScene(small.slice(0, 1), { ...ctx, history: ["snow-crow"] })?.id).toBe("snow-crow");
    expect(pickScene([], { ...ctx, history: [] })).toBeNull();
  });
});

describe("layers", () => {
  const seq = (n: number) => { let i = 0; return () => ((i = (i * 9301 + 49297) % 233280) / 233280 + n) % 1; };

  it("keeps every flake on the painting however long it snows", () => {
    const random = seq(0.3);
    const flakes = makeFlakes(50, random);
    for (let t = 0; t < 600; t += 0.05) stepFlakes(flakes, 0.05, random);
    expect(flakes).toHaveLength(50);
    expect(flakes.every((f) => f.y >= 0 && f.y <= 1 && f.x >= 0 && f.x <= 1)).toBe(true);
  });

  it("keeps every raindrop inside its area, even after a long pause", () => {
    const random = seq(0.6);
    const drops = makeDrops(40, random);
    for (const dt of [0.05, 0.05, 3.7, 0.05, 12]) stepDrops(drops, dt, random);
    expect(drops.every((d) => d.y >= 0 && d.y <= 1 && d.x >= 0 && d.x <= 1)).toBe(true);
  });

  it("keeps candle flicker between half and full", () => {
    const v = Array.from({ length: 1000 }, (_, i) => flicker(i * 0.37, i));
    expect(Math.min(...v)).toBeGreaterThanOrEqual(0.5);
    expect(Math.max(...v)).toBeLessThanOrEqual(1);
  });

  it("draws every layer kind and the light of the hour", () => {
    const calls: string[] = [];
    const ctx = new Proxy({ canvas: { width: 320, height: 180 } } as Record<string | symbol, unknown>, {
      get: (o, k) => o[k] ?? (k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop: () => undefined }) : (...a: unknown[]) => void calls.push(`${String(k)}:${a.length}`)),
      set: (o, k, v) => ((o[k] = v), true),
    }) as unknown as CanvasRenderingContext2D;
    const layers: Layer[] = [
      { kind: "snow", count: 3 },
      { kind: "steam", at: [0.5, 0.6], strength: 0.5 },
      { kind: "glow", at: [0.2, 0.3], radius: 0.1, color: [255, 200, 120], strength: 0.2 },
      { kind: "mist", rows: [0.4] },
      { kind: "glints", area: [0.6, 0.6, 1, 1], count: 3 },
      { kind: "fireflies", area: [0, 0.3, 1, 0.8], count: 2 },
      { kind: "breath", low: 0.8, high: 0.6 },
      { kind: "rain", area: [0.4, 0, 1, 0.6], count: 3, hole: [0.45, 0.55, 0.1, 0.2] },
      { kind: "ripples", area: [0.6, 0.6, 0.9, 0.7], count: 2 },
    ];
    const stage = createStage(ctx, {} as CanvasImageSource, layers, "night", seq(0.1));
    stage.frame(0);
    stage.frame(1);
    expect(calls.filter((c) => c.startsWith("drawImage"))).toHaveLength(2);
    expect(calls.filter((c) => c.startsWith("fillRect")).length).toBeGreaterThan(4);
    expect(calls.filter((c) => c.startsWith("clip"))).toEqual(["clip:0", "clip:1", "clip:0", "clip:1"]);
    expect(calls.filter((c) => c.startsWith("save")).length).toBe(calls.filter((c) => c.startsWith("restore")).length);
  });
});

describe("seeded", () => {
  it("repeats for a seed and stays in [0, 1)", () => {
    const a = Array.from({ length: 50 }, seeded(7));
    expect(Array.from({ length: 50 }, seeded(7))).toEqual(a);
    expect(Array.from({ length: 50 }, seeded(8))).not.toEqual(a);
    expect(a.every((v) => v >= 0 && v < 1)).toBe(true);
  });
});

describe("breath", () => {
  it("rises for five seconds and settles for five", () => {
    expect([breathPhase(0), breathPhase(5), breathPhase(10)].map((v) => Math.round(v * 100) / 100)).toEqual([0, 1, 0]);
    expect([breathingIn(1), breathingIn(6), breathingIn(11)]).toEqual([true, false, true]);
  });
});
