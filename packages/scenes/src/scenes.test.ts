import { describe, expect, it, vi } from "vitest";
import { DARK, INK_SECONDS, INDOORS, MOVE_SECONDS, POLES, REST, crossarm, pathAt, between, grove, wireAt, breathPhase, inkTree, breathingIn, createStage, flicker, makeDrops, makeFlakes, pickScene, season, seeded, stepDrops, stepFlakes, timeOfDay, type Layer, type SceneMeta } from "./index";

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

describe("ink tree", () => {
  const strokes = (tree: ReturnType<typeof inkTree>) => [...tree.ground, ...tree.trunk, ...tree.branches];

  it("stays in the part of the paper a phone shows, clear of the top and bottom, for any seed", () => {
    for (let seed = 0; seed < 100; seed++) {
      const tree = inkTree(seeded(seed));
      const all = [...strokes(tree), ...tree.buds];
      expect(Math.min(...all.map((d) => d.x - d.r))).toBeGreaterThanOrEqual(0.86);
      expect(Math.max(...all.map((d) => d.x + d.r))).toBeLessThanOrEqual(1.53);
      expect(Math.min(...all.map((d) => d.y - d.r))).toBeGreaterThanOrEqual(0.1);
      expect(Math.max(...all.map((d) => d.y + d.r))).toBeLessThanOrEqual(0.9);
      expect(tree.buds.length).toBeGreaterThan(0);
    }
  });

  it("grows each twig from a branch already drawn", () => {
    for (const seed of [1, 2, 3]) {
      const tree = inkTree(seeded(seed));
      const drawn = [...tree.trunk.map((d) => ({ ...d, at: 0 })), ...tree.branches];
      for (const d of tree.branches) {
        expect(drawn.some((e) => e !== d && e.at <= d.at && Math.hypot(e.x - d.x, e.y - d.y) < 0.025)).toBe(true);
      }
    }
  });

  it("is the same tree for the same seed, so it holds still across steps", () => {
    expect(inkTree(seeded(3))).toEqual(inkTree(seeded(3)));
    expect(inkTree(seeded(3))).not.toEqual(inkTree(seeded(4)));
  });

  /** Counts canvas calls on the screen and on the off-screen picture of finished parts. */
  const draw = (parts: number, after: number | number[], still = false) => {
    const calls = { screen: {} as Record<string, number>, picture: {} as Record<string, number>, pictures: 0 };
    const counter = (on: "screen" | "picture", extra: Record<string | symbol, unknown> = {}) =>
      new Proxy(extra, {
        get: (o, k) => o[k] ?? (() => void (calls[on][String(k)] = (calls[on][String(k)] ?? 0) + 1)),
        set: (o, k, v) => ((o[k] = v), true),
      }) as unknown as CanvasRenderingContext2D;
    vi.stubGlobal(
      "OffscreenCanvas",
      class {
        constructor() {
          calls.pictures++;
        }
        getContext = () => counter("picture");
      },
    );
    try {
      const stage = createStage(counter("screen", { canvas: { width: 1600, height: 900 } }), {} as CanvasImageSource, [{ kind: "inkTree", parts, season: "winter" }], "day", seeded(1), still);
      stage.frame(10);
      for (const dt of [after].flat()) {
        calls.screen = {};
        stage.frame(10 + dt);
      }
      return calls;
    } finally {
      vi.unstubAllGlobals();
    }
  };
  const done = 2 * INK_SECONDS;
  const arcs = (parts: number, after: number | number[], still = false) => draw(parts, after, still).picture.arc ?? 0;

  it("draws only the parts reached, the newest one as you watch, and all of it when still", () => {
    const ground = arcs(1, done);
    expect(arcs(0, done)).toBe(0);
    expect(arcs(1, 0)).toBeLessThan(arcs(1, INK_SECONDS / 2));
    expect(arcs(1, INK_SECONDS / 2)).toBeLessThan(ground);
    expect(arcs(2, 0)).toBeGreaterThanOrEqual(ground);
    expect(arcs(2, 0)).toBeLessThan(arcs(2, done));
    expect(arcs(2, 0, true)).toBe(arcs(2, done));
    expect(arcs(4, done)).toBeGreaterThan(arcs(3, done));
    expect(draw(4, done).picture.strokeRect).toBeUndefined();
    expect(draw(5, done).picture.strokeRect).toBe(1);
  });

  it("adds each dab to one picture once, however many frames it takes, and only shows that picture", () => {
    const frames = Array.from({ length: 40 }, (_, i) => (i * done) / 39);
    const calls = draw(3, frames);
    expect(calls.picture.arc).toBe(arcs(3, done));
    expect(calls.pictures).toBe(1);
    expect(calls.screen.arc).toBeUndefined();
    expect(calls.screen.drawImage).toBe(2);
  });
});

describe("bamboo", () => {
  it("eases from one pose to the next and holds there", () => {
    const left = { ...REST, reach: 1, lean: -1 };
    expect(between(REST, left, 0)).toEqual(REST);
    expect(between(REST, left, 1)).toEqual(left);
    expect(between(REST, left, 7)).toEqual(left);
    expect(between(REST, left, -1)).toEqual(REST);
    expect(between(REST, left, 0.5).lean).toBeCloseTo(-0.5);
  });

  it("is the same grove for the same seed", () => {
    expect(grove(seeded(5))).toEqual(grove(seeded(5)));
  });

  it("stays in the part of the paper a phone shows, in every pose, every move between poses and anywhere in the camera's drift", () => {
    const poses = [REST, { ...REST, reach: 1, lean: -1 }, { ...REST, reach: 1, lean: 1 }, { ...REST, reach: 0.3, flutter: 1 }, { ...REST, fold: 1 }];
    for (let seed = 0; seed < 20; seed++) {
      const inside = poses.every((from) => poses.every((to) => staysInPhoneCrop((start) => ({ kind: "bamboo", from, to, start }), seed)));
      expect(inside, `seed ${seed}`).toBe(true);
    }
  });
});

describe("call", () => {
  const lit = { mine: 1, theirs: 1, out: 1, back: 1, moon: 1 };

  it("stays in the part of the paper a phone shows, dark or lit, as it moves between them", () => {
    for (const [from, to] of [[DARK, lit], [lit, DARK]] as const) {
      expect(staysInPhoneCrop((start) => ({ kind: "call", from, to, start }), 0)).toBe(true);
    }
  });

  it("hangs the wire from the top of one pole to the other, sagging in between", () => {
    POLES.forEach((pole, end) => expect(wireAt(end)).toEqual(crossarm(pole)));
    expect(wireAt(0.5)[1]).toBeGreaterThan((wireAt(0)[1] + wireAt(1)[1]) / 2);
  });

  it("runs no lights along the wire until the call begins, and every light shows when still", () => {
    const arcs = (call: typeof lit, still = false) => count("arc", { kind: "call", from: call, to: call, start: 0 }, still);
    expect(arcs({ ...lit, out: 0, back: 0, moon: 0 })).toBe(0);
    expect(arcs({ ...lit, back: 0, moon: 0 })).toBe(5);
    expect(arcs({ ...lit, moon: 0 }, true)).toBe(10);
    expect(arcs({ ...lit, out: 0.35, back: 0, moon: 0 }, true)).toBe(2);
  });
});

describe("walk", () => {
  const home = { door: 1, out: 1, lamp: 1, back: 1, birds: 1 };

  it("stays in the part of the paper a phone shows, indoors or home again, as it moves between them", () => {
    for (const [from, to] of [[INDOORS, home], [home, INDOORS]] as const) {
      expect(staysInPhoneCrop((start) => ({ kind: "walk", from, to, start }), 0)).toBe(true);
    }
  });

  it("leaves footprints along the path out, then back", () => {
    const prints = (walk: typeof home) => count("ellipse", { kind: "walk", from: walk, to: walk, start: 0 }, true);
    const none = prints(INDOORS);
    expect(prints({ ...home, back: 0 }) - none).toBe(14);
    expect(prints(home) - none).toBe(28);
  });

  it("starts the path at your door and narrows it toward the corner", () => {
    expect(pathAt(0).slice(0, 2)).toEqual([1.0, 0.87]);
    expect(pathAt(1)[2]).toBeLessThan(pathAt(0)[2]);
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

/** Whether everything a moving layer draws stays in the 4:5 part of a 16:9 painting a phone shows at focus 0.85, through the move and anywhere in the camera's drift. */
function staysInPhoneCrop(layer: (start: number) => Layer, seed: number) {
  const [w, h] = [1600, 900];
  const crop = 0.8 * h;
  const left = 0.85 * (w - crop);
  let inside = true;
  let [tx, ty, s] = [0, 0, 1];
  const saved: number[][] = [];
  const check = (x: number, y: number) => {
    const [sx, sy] = [tx + x * s, ty + y * s];
    inside &&= sx >= left && sx <= left + crop && sy >= 0 && sy <= h;
  };
  const ctx = new Proxy({ canvas: { width: w, height: h } } as Record<string | symbol, unknown>, {
    get: (o, k) => {
      if (k in o) return o[k];
      if (k === "translate") return (x: number, y: number) => ([tx, ty] = [tx + x, ty + y]);
      if (k === "scale") return (k2: number) => (s *= k2);
      if (k === "save") return () => saved.push([tx, ty, s]);
      if (k === "restore") return () => ([tx = 0, ty = 0, s = 1] = saved.pop() ?? []);
      if (k === "fillRect") return (x: number, y: number, rw: number, rh: number) => [check(x, y), check(x + rw, y + rh)];
      if (k === "arc") return (x: number, y: number, r: number) => [check(x - r, y - r), check(x + r, y + r)];
      if (k === "ellipse")
        return (x: number, y: number, rx: number, ry: number) => {
          const r = Math.max(rx, ry);
          return [check(x - r, y - r), check(x + r, y + r)];
        };
      if (k === "moveTo" || k === "lineTo" || k === "quadraticCurveTo" || k === "bezierCurveTo")
        return (...a: number[]) => {
          for (let i = 0; i < a.length; i += 2) check(a[i] ?? 0, a[i + 1] ?? 0);
        };
      if (k === "createRadialGradient") return () => ({ addColorStop: () => undefined });
      return () => undefined;
    },
    set: (o, k, v) => ((o[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  for (const start of [0, 22, 30, 66, 90]) {
    const stage = createStage(ctx, {} as CanvasImageSource, [layer(start)], "day", seeded(seed), false);
    for (let t = start; t < start + 2 * MOVE_SECONDS; t += 0.3) stage.frame(t);
  }
  return inside;
}

/** How many times one frame of a layer calls the canvas `method`. */
function count(method: string, layer: Layer, still = false) {
  let n = 0;
  const ctx = new Proxy({ canvas: { width: 1600, height: 900 } } as Record<string | symbol, unknown>, {
    get: (o, k) => (k in o ? o[k] : k === method ? () => n++ : () => ({ addColorStop: () => undefined })),
    set: (o, k, v) => ((o[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  createStage(ctx, {} as CanvasImageSource, [layer], "day", seeded(1), still).frame(1);
  return n;
}
