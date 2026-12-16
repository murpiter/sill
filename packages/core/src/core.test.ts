import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS as s, decide, feedOf, isFeed, isPull, programState, pullCounts, lookbackStart, normalizeSettings, passUntil, type Pull, type SillEvent } from "./index";

const MIN = 60_000;
const attempt = (at: number): SillEvent => ({ type: "attempt", feed: "tiktok", at });

describe("normalizeSettings", () => {
  it("uses defaults and clamps unsafe values", () => {
    expect(normalizeSettings()).toEqual(s);
    expect(normalizeSettings({ pauseSeconds: 1, passMinutes: 1e9 })).toMatchObject({ pauseSeconds: 6, passMinutes: 120 });
    expect(normalizeSettings({ pauseSeconds: Number.NaN }).pauseSeconds).toBe(10);
  });
});

describe("feedOf", () => {
  it("recognises the feeds and their subdomains over https only", () => {
    expect(feedOf("https://www.instagram.com/reels/")).toBe("instagram");
    expect(feedOf("https://m.youtube.com/")).toBe("youtube");
    expect(feedOf("https://tiktok.com")).toBe("tiktok");
    for (const bad of ["http://youtube.com/", "https://youtube.com.evil.example/", "https://notyoutube.com/", "javascript:alert(1)//youtube.com", "youtube.com", ""])
      expect(feedOf(bad)).toBeNull();
  });
});

describe("isFeed", () => {
  it("accepts only known feeds", () => {
    expect(isFeed("youtube")).toBe(true);
    expect(isFeed("<script>")).toBe(false);
    expect(isFeed(undefined)).toBe(false);
  });
});

describe("decide", () => {
  it("ignores events stamped in the future", () => {
    const ev: SillEvent[] = [{ type: "opened_anyway", feed: "tiktok", at: MIN, passUntil: 11 * MIN }, attempt(MIN), attempt(MIN)];
    expect(decide(ev, "tiktok", 0, s)).toEqual({ action: "pause", seconds: 10, offerWave: false });
  });

  it("gives the same answer on the lookback slice as on the full history", () => {
    const now = 100 * MIN;
    const ev: SillEvent[] = [
      { type: "wave_done", at: 0 },
      attempt(now - 20 * MIN),
      { type: "opened_anyway", feed: "tiktok", at: now - 10 * MIN, passUntil: now },
      attempt(now - 5 * MIN),
      attempt(now - MIN),
    ];
    const slice = ev.filter((e) => e.at >= lookbackStart(now, s));
    expect(decide(slice, "tiktok", now, s)).toEqual(decide(ev, "tiktok", now, s));
    expect(decide(ev, "tiktok", now, s)).toEqual({ action: "pause", seconds: 10, offerWave: true });
  });

  it("pauses a first attempt without the Wave", () => {
    expect(decide([], "instagram", 0, s)).toEqual({ action: "pause", seconds: 10, offerWave: false });
  });

  it("allows during a pass for the same feed only, until it ends", () => {
    const ev: SillEvent[] = [{ type: "opened_anyway", feed: "instagram", at: 0, passUntil: passUntil(0, s) }];
    expect(decide(ev, "instagram", 10 * MIN - 1, s).action).toBe("allow");
    expect(decide(ev, "instagram", 10 * MIN, s).action).toBe("pause");
    expect(decide(ev, "youtube", MIN, s).action).toBe("pause");
  });

  it("offers the Wave exactly at the threshold inside the window", () => {
    expect(decide([attempt(0)], "tiktok", MIN, s)).toMatchObject({ offerWave: false });
    expect(decide([attempt(0), attempt(MIN)], "tiktok", 2 * MIN, s)).toMatchObject({ offerWave: true });
    expect(decide([attempt(0), attempt(MIN)], "tiktok", 16 * MIN, s)).toMatchObject({ offerWave: false });
  });

  it("counts only attempts after the last Wave", () => {
    const ev: SillEvent[] = [attempt(0), attempt(MIN), { type: "wave_done", at: 2 * MIN }];
    expect(decide(ev, "tiktok", 3 * MIN, s)).toMatchObject({ offerWave: false });
    expect(decide([...ev, attempt(4 * MIN), attempt(5 * MIN)], "tiktok", 6 * MIN, s)).toMatchObject({ offerWave: true });
  });
});

describe("programState", () => {
  const day = (n: number, at: number): SillEvent => ({ type: "day_done", day: n, at });
  const D = 24 * 60 * MIN;
  const noon = new Date(2026, 11, 1, 12).getTime();

  it("starts at day one", () => {
    expect(programState([], noon)).toEqual({ day: 1, doneToday: false, finished: false });
  });

  it("moves on by days done, not days passed, and keeps a gap free", () => {
    const ev = [day(1, noon), day(2, noon + D)];
    expect(programState(ev, noon + D)).toEqual({ day: 3, doneToday: true, finished: false });
    expect(programState(ev, noon + 20 * D)).toEqual({ day: 3, doneToday: false, finished: false });
  });

  it("counts a repeated day once, ignores the future, and stops at thirty", () => {
    expect(programState([day(1, noon), day(1, noon + D)], noon + D).day).toBe(2);
    expect(programState([day(1, noon + D)], noon).day).toBe(1);
    const all = Array.from({ length: 31 }, (_, i) => day(i + 1, noon + i * D));
    expect(programState(all, noon + 40 * D)).toMatchObject({ day: 30, finished: true });
  });
});

describe("pullCounts", () => {
  it("counts named pulls, most frequent first", () => {
    const wave = (pull?: Pull): SillEvent => (pull ? { type: "wave_done", at: 0, pull } : { type: "wave_done", at: 0 });
    expect(pullCounts([wave("habit"), wave("bored"), wave("habit"), wave()])).toEqual([["habit", 2], ["bored", 1]]);
    expect(isPull("habit")).toBe(true);
    expect(isPull("<b>")).toBe(false);
  });
});
