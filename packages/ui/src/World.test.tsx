import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import type { LocalStore } from "@sill/core";
import { MemoryStore } from "@sill/core/testing";
import { Threshold } from "./Threshold";
import { MOVE_SECONDS, type Layer } from "@sill/scenes";
import { WORLDS_BY_ID, type World } from "./worlds";

const apple = WORLDS_BY_ID["warm-apple"];
const types = async (store: MemoryStore) => (await store.list()).map((e) => e.type);

async function changeMind(store: LocalStore) {
  render(<Threshold feed="youtube" store={store} />);
  fireEvent.click(await screen.findByRole("button", { name: /changed my mind/i }));
}

describe("World", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("is offered after changing your mind and walks the steps at your pace", async () => {
    const store = new MemoryStore();
    await changeMind(store);
    fireEvent.click(await screen.findByRole("button", { name: /warm apple/i }));
    expect(screen.getByText(apple.steps[0]?.title ?? "missing")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Step 1 of 5" })).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(screen.getByText(apple.steps[0]?.title ?? "missing")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("img", { name: "Step 1 of 5" })).toBeTruthy();
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByText(apple.keepsake)).toBeTruthy();
    await waitFor(async () => expect((await types(store)).filter((t) => t === "world_done")).toHaveLength(1));
    expect((await store.list()).at(-1)).toMatchObject({ type: "world_done", world: "warm-apple" });

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(document.activeElement?.textContent).toMatch(/good choice/i);
    expect(screen.queryByRole("button", { name: /warm apple/i })).toBeNull();
  });

  it("goes back to the choice from the first step without recording anything", async () => {
    const store = new MemoryStore();
    await changeMind(store);
    fireEvent.click(await screen.findByRole("button", { name: /warm apple/i }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: /warm apple/i })).toBeTruthy();
    await waitFor(async () => expect(await types(store)).toEqual(["attempt", "changed_mind"]));
  });

  it.each([
    ["fails", () => Promise.reject(new Error("quota"))],
    ["never answers", () => new Promise<never>(() => undefined)],
  ])("still finishes when storing %s, and opens the program after a bounded wait", async (_, append) => {
    const store = new MemoryStore();
    await changeMind(store);
    store.append = append;
    const replace = vi.fn();
    vi.stubGlobal("location", { replace });
    fireEvent.click(await screen.findByRole("button", { name: /warm apple/i }));
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText(apple.keepsake)).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: /30 days/i }), { detail: 1 });
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(replace).toHaveBeenCalledWith("?");
  });

  it("waits for the keepsake to be stored before opening the program, and leaves modified clicks to the browser", async () => {
    const store = new MemoryStore();
    await changeMind(store);
    const write = store.append.bind(store);
    store.append = (e) => new Promise((r) => setTimeout(() => r(write(e)), 200));
    const replace = vi.fn();
    vi.stubGlobal("location", { replace });
    fireEvent.click(await screen.findByRole("button", { name: /warm apple/i }));
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole("button", { name: /next|done/i }));
    const link = screen.getByRole("link", { name: /30 days/i });
    let leftToBrowser = false;
    const stopNavigation = (e: Event) => {
      leftToBrowser = !e.defaultPrevented;
      e.preventDefault();
    };
    window.addEventListener("click", stopNavigation);
    fireEvent.click(link, { detail: 1, metaKey: true });
    window.removeEventListener("click", stopNavigation);
    expect(leftToBrowser).toBe(true);
    fireEvent.click(link, { detail: 1 });
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(replace).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(150));
    expect(replace).toHaveBeenCalledTimes(1);
    expect((await store.list()).at(-1)?.type).toBe("world_done");
  });

  it("ignores the second click of a double click as the panel changes", async () => {
    const store = new MemoryStore();
    render(<Threshold feed="youtube" store={store} />);
    const mind = await screen.findByRole("button", { name: /changed my mind/i });
    fireEvent.click(mind, { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: /warm apple/i }), { detail: 2 });
    fireEvent.click(screen.getByRole("button", { name: /warm apple/i }), { detail: 1 });
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Done" }), { detail: 2 });
    expect(screen.getByRole("img", { name: "Step 5 of 5" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Done" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Close" }), { detail: 2 });
    expect(screen.getByText(apple.keepsake)).toBeTruthy();
  });

  it("records the world you chose", async () => {
    const store = new MemoryStore();
    await changeMind(store);
    fireEvent.click(await screen.findByRole("button", { name: /^rain/i }));
    expect(screen.getByText(WORLDS_BY_ID.rain.steps[0].title)).toBeTruthy();
    for (let i = 0; i < WORLDS_BY_ID.rain.steps.length; i++) fireEvent.click(screen.getByRole("button", { name: /next|done/i }));
    expect(screen.getByText(WORLDS_BY_ID.rain.keepsake)).toBeTruthy();
    await waitFor(async () => expect((await store.list()).at(-1)).toMatchObject({ type: "world_done", world: "rain" }));
  });

  it.each(Object.values(WORLDS_BY_ID))("$id keeps its living layers on the painting from the first step to the last", (world) => {
    const inside = (v: number) => v >= 0 && v <= 1;
    for (const warmth of [0, 0.5, 1]) {
      for (const l of world.layers(warmth, [], 0)) {
        if ("area" in l) expect(l.area.every(inside)).toBe(true);
        if ("at" in l) expect(l.at.every(inside)).toBe(true);
        if ("hole" in l && l.hole) expect(l.hole.every(inside)).toBe(true);
      }
    }
  });

  it("adds one part of the ink tree per step, from nothing to the seal", () => {
    const parts = (w: number) => WORLDS_BY_ID["ink-tree"].layers(w, [], 0).map((l) => (l.kind === "inkTree" ? l.parts : -1));
    expect([0, 0.2, 1].map(parts)).toEqual([[0], [1], [5]]);
  });

  describe("stretch", () => {
    let now = 0;
    let layers: MockInstance<World["layers"]>;
    const bamboo = () =>
      layers.mock.results.map(({ value }) => {
        const [l] = value as Layer[];
        return l?.kind === "bamboo" ? l : undefined;
      });
    const press = (name: string, after: number) => {
      now += after * 1000;
      fireEvent.click(screen.getByRole("button", { name }));
    };
    beforeEach(async () => {
      now = 0;
      layers = vi.spyOn(WORLDS_BY_ID.stretch, "layers");
      vi.spyOn(performance, "now").mockImplementation(() => now);
      await changeMind(new MemoryStore());
      fireEvent.click(await screen.findByRole("button", { name: /stretch/i }));
    });

    it("moves the bamboo from the pose you were in, forward and back", () => {
      press("Next", 0);
      press("Next", 10);
      press("Next", 10);
      press("Back", 10);
      expect(bamboo().slice(-2).map((l) => [l?.from.lean, l?.to.lean])).toEqual([[-1, 1], [1, -1]]);
    });

    it("rises out of the fold when you go back from it", () => {
      for (let i = 0; i < 5; i++) press("Next", 10);
      press("Back", 10);
      expect(bamboo().at(-1)).toMatchObject({ from: { fold: 1 }, to: { fold: 0, flutter: 1 } });
    });

    it("starts a step taken mid-move from where the bamboo is on screen", () => {
      press("Next", 10);
      press("Next", MOVE_SECONDS / 2);
      const from = bamboo().at(-1)?.from;
      expect(from?.reach).toBeCloseTo(0.5);
      expect(from?.lean).toBe(0);
    });
  });

  it("lights your window first, then theirs, and ends with the moon", () => {
    const call = WORLDS_BY_ID.call;
    let layers = call.layers(0, [], 0);
    expect(layers[0]).toMatchObject({ kind: "call", from: { mine: 0 }, to: { mine: 0.6, theirs: 0 } });
    layers = call.layers(1, layers, 10);
    expect(layers[0]).toMatchObject({ from: { mine: 0.6 }, to: { theirs: 1, moon: 1 }, start: 10 });
  });

  it("walks out to the corner, lights the lamp and comes home", () => {
    const walk = WORLDS_BY_ID.walk;
    let layers = walk.layers(0, [], 0);
    expect(layers[0]).toMatchObject({ kind: "walk", from: { door: 0 }, to: { door: 0.4, out: 0 } });
    layers = walk.layers(1, layers, 10);
    expect(layers[0]).toMatchObject({ from: { door: 0.4 }, to: { out: 1, lamp: 1, back: 1 }, start: 10 });
  });

  it("thins the rain as the steps go on", () => {
    const drops = (w: number) => WORLDS_BY_ID.rain.layers(w, [], 0).find((l) => l.kind === "rain");
    expect(drops(1)?.count).toBeGreaterThan(0);
    expect(drops(1)?.count).toBeLessThan(drops(0)?.count ?? 0);
  });

  describe("sound", () => {
    const played: { src: string; loop: boolean; paused: boolean }[] = [];
    let refuse = false;
    beforeEach(() => {
      played.length = 0;
      refuse = false;
      vi.stubGlobal(
        "Audio",
        class {
          loop = false;
          volume = 1;
          paused = true;
          constructor(readonly src: string) {
            played.push(this);
          }
          abort?: (e: Error) => void;
          play() {
            this.paused = false;
            if (refuse) return Promise.reject(new Error("NotAllowedError"));
            return new Promise<void>((_, reject) => (this.abort = reject));
          }
          pause() {
            this.paused = true;
            this.abort?.(new Error("AbortError"));
          }
        },
      );
    });

    async function openRain() {
      await changeMind(new MemoryStore());
      fireEvent.click(await screen.findByRole("button", { name: /^rain/i }));
      return screen.getByRole("button", { name: "Sound" });
    }

    it("is off until turned on, loops across steps and stops when you leave", async () => {
      const toggle = await openRain();
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      expect(played).toHaveLength(0);
      fireEvent.click(toggle);
      expect(played).toMatchObject([{ src: WORLDS_BY_ID.rain.sound, loop: true, paused: false }]);
      for (let i = 0; i < WORLDS_BY_ID.rain.steps.length; i++) fireEvent.click(screen.getByRole("button", { name: /next|done/i }));
      expect(screen.getByRole("button", { name: "Sound" }).getAttribute("aria-pressed")).toBe("true");
      expect(played).toHaveLength(1);
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(played[0]?.paused).toBe(true);
    });

    it("stops when turned off, even while it is still starting", async () => {
      const toggle = await openRain();
      fireEvent.click(toggle);
      fireEvent.click(toggle);
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      expect(played[0]?.paused).toBe(true);
      fireEvent.click(toggle);
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(played.map((a) => a.paused)).toEqual([true, false]);
      expect(toggle.getAttribute("aria-pressed")).toBe("true");
    });

    it("turns back off when the browser refuses to play", async () => {
      refuse = true;
      const toggle = await openRain();
      fireEvent.click(toggle);
      await waitFor(() => expect(toggle.getAttribute("aria-pressed")).toBe("false"));
    });

    it("is not offered by a world without a recording", async () => {
      await changeMind(new MemoryStore());
      fireEvent.click(await screen.findByRole("button", { name: /warm apple/i }));
      expect(screen.queryByRole("button", { name: "Sound" })).toBeNull();
    });
  });

  it("can be declined", async () => {
    await changeMind(new MemoryStore());
    fireEvent.click(await screen.findByRole("button", { name: /just sit/i }));
    expect(screen.queryByRole("button", { name: /warm apple/i })).toBeNull();
  });
});
