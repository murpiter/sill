import { describe, expect, it } from "vitest";
import { pickScene, season, timeOfDay, type SceneMeta } from "./index";

const cat: SceneMeta[] = [
  { id: "snow-crow", kind: "window", seasons: ["winter"] },
  { id: "summer-rain", kind: "window", seasons: ["summer"] },
  { id: "fox-tea", kind: "story" },
  { id: "warm-apple", kind: "ritual", times: ["dusk", "night"] },
  { id: "morning-steam", kind: "ritual", times: ["dawn"] },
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
  it("falls back to the least recently shown scene", () => {
    const history = ["fox-tea", "warm-apple", "snow-crow", "morning-steam", "summer-rain"];
    expect(pickScene(cat, { ...ctx, history }, 10)?.id).toBe("fox-tea");
    expect(pickScene([], { ...ctx, history: [] })).toBeNull();
  });
});
