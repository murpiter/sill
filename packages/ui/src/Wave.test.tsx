import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@sill/core/testing";
import { PROGRAM } from "./program-days";
import { Threshold } from "./Threshold";

const MIN = 60_000;

async function pulledStore() {
  const store = new MemoryStore();
  const now = Date.now();
  for (const m of [3, 2, 1]) await store.append({ type: "attempt", feed: "tiktok", at: now - m * MIN });
  return store;
}

const tick = async (seconds: number) => {
  for (let i = 0; i < seconds * 4; i++) await act(() => vi.advanceTimersByTimeAsync(250));
};

const types = async (store: MemoryStore) => (await store.list()).map((e) => e.type);

describe("Wave", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["setTimeout", "clearTimeout", "Date", "performance"] }));
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("is offered only after frequent openings", async () => {
    render(<Threshold feed="tiktok" store={new MemoryStore()} />);
    await screen.findByRole("button", { name: /changed my mind/i });
    expect(screen.queryByRole("button", { name: /ride the wave/i })).toBeNull();
  });

  it("walks through the cues, records the pull and offers today's small thing", async () => {
    const store = await pulledStore();
    for (const d of [3, 2]) await store.append({ type: "day_done", at: Date.now() - d * 86_400_000 });
    render(<Threshold feed="tiktok" store={store} />);
    fireEvent.click(await screen.findByRole("button", { name: /ride the wave/i }));
    expect(screen.getByText(/like a wave/i)).toBeTruthy();
    expect(screen.getByText(/breathe in/i)).toBeTruthy();
    await tick(10);
    expect(screen.getByText(/where do you feel it/i)).toBeTruthy();
    await tick(50);

    const lonely = screen.getByRole("button", { name: "Lonely" });
    fireEvent.click(lonely);
    expect(lonely.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /something small instead/i }));
    await screen.findByText(/something small, then/i);
    await screen.findByText(new RegExp(PROGRAM[2]?.thing.title ?? "missing"));
    const events = await store.list();
    expect(events.find((e) => e.type === "wave_done")).toMatchObject({ pull: "lonely" });
    expect(events.at(-1)?.type).toBe("changed_mind");
  });

  it("lets the pull go unnamed and opens the feed after the wave", async () => {
    const store = await pulledStore();
    const onProceed = vi.fn();
    render(<Threshold feed="tiktok" store={store} onProceed={onProceed} />);
    fireEvent.click(await screen.findByRole("button", { name: /ride the wave/i }));
    await tick(60);
    const chip = screen.getByRole("button", { name: "Bored" });
    fireEvent.click(chip);
    fireEvent.click(chip);
    fireEvent.click(screen.getByRole("button", { name: /open tiktok anyway/i }));
    await waitFor(() => expect(onProceed).toHaveBeenCalledTimes(1));
    const wave = (await store.list()).find((e) => e.type === "wave_done");
    expect(wave && "pull" in wave).toBe(false);
    expect((await types(store)).at(-1)).toBe("opened_anyway");
  });

  it("records one outcome when both endings are clicked at once", async () => {
    const store = await pulledStore();
    const onProceed = vi.fn();
    render(<Threshold feed="tiktok" store={store} onProceed={onProceed} />);
    fireEvent.click(await screen.findByRole("button", { name: /ride the wave/i }));
    await tick(60);
    fireEvent.click(screen.getByRole("button", { name: /open tiktok anyway/i }));
    fireEvent.click(screen.getByRole("button", { name: /something small instead/i }));
    await waitFor(() => expect(onProceed).toHaveBeenCalledTimes(1));
    expect(await types(store)).toEqual(["attempt", "attempt", "attempt", "attempt", "wave_done", "opened_anyway"]);
  });

  it("still offers something small when reading storage fails", async () => {
    const store = await pulledStore();
    render(<Threshold feed="tiktok" store={store} />);
    fireEvent.click(await screen.findByRole("button", { name: /ride the wave/i }));
    store.list = () => Promise.reject(new Error("broken"));
    await tick(60);
    fireEvent.click(screen.getByRole("button", { name: /something small instead/i }));
    expect(await screen.findByText(new RegExp(PROGRAM[0]?.thing.title ?? "missing"))).toBeTruthy();
  });

  it("leaving early records nothing and returns to the pause", async () => {
    const store = await pulledStore();
    render(<Threshold feed="tiktok" store={store} />);
    fireEvent.click(await screen.findByRole("button", { name: /ride the wave/i }));
    await tick(5);
    fireEvent.click(screen.getByRole("button", { name: /enough, go back/i }));
    expect(screen.getByRole("button", { name: /open tiktok anyway · 5/i })).toBeTruthy();
    expect(await types(store)).toEqual(["attempt", "attempt", "attempt", "attempt"]);
  });
});
