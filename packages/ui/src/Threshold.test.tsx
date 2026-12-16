import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LocalStore } from "@sill/core";
import { MemoryStore } from "@sill/core/testing";
import { Threshold } from "./Threshold";

describe("Threshold", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("gates 'open anyway' behind the pause", async () => {
    render(<Threshold feed="tiktok" store={new MemoryStore()} />);
    const open = await screen.findByRole<HTMLButtonElement>("button", { name: /open tiktok anyway/i });
    expect(open.disabled).toBe(true);
    for (let i = 0; i < 10; i++) await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(open.disabled).toBe(false);
  });

  it("lets you change your mind during the pause", async () => {
    const store = new MemoryStore();
    render(<Threshold feed="tiktok" store={store} />);
    fireEvent.click(await screen.findByRole("button", { name: /changed my mind/i }));
    await screen.findByText(/good choice/i);
    await waitFor(async () => expect((await store.list()).map((e) => e.type)).toEqual(["attempt", "changed_mind"]));
  });

  it("lets the feed through while a pass is active and records no attempt", async () => {
    const store = new MemoryStore();
    const now = Date.now();
    await store.append({ type: "opened_anyway", feed: "youtube", at: now, passUntil: now + 60_000 });
    render(<Threshold feed="youtube" store={store} />);
    await screen.findByText(/still open/i);
    expect((await store.list()).filter((e) => e.type === "attempt")).toEqual([]);
  });

  it("ignores the gated button, then opens with a pass that lets the next visit through", async () => {
    const store = new MemoryStore();
    render(<Threshold feed="instagram" store={store} />);
    const open = await screen.findByRole("button", { name: /open instagram anyway/i });
    fireEvent.click(open);
    expect((await store.list()).map((e) => e.type)).toEqual(["attempt"]);

    for (let i = 0; i < 10; i++) await act(() => vi.advanceTimersByTimeAsync(1000));
    fireEvent.click(open);
    await screen.findByText(/tap on the window/i);
    const pass = (await store.list()).at(-1);
    expect(pass).toMatchObject({ type: "opened_anyway", feed: "instagram" });
    expect(pass?.type === "opened_anyway" && pass.passUntil - pass.at).toBe(10 * 60_000);

    cleanup();
    render(<Threshold feed="instagram" store={store} />);
    await screen.findByText(/still open/i);
  });

  it("still pauses when storage fails", async () => {
    const fail = () => Promise.reject(new Error("quota"));
    const broken: LocalStore = { append: fail, list: fail, getSceneHistory: fail, setSceneHistory: fail, eraseAll: fail };
    render(<Threshold feed="tiktok" store={broken} />);
    expect(await screen.findByRole("button", { name: /changed my mind/i })).toBeTruthy();
  });

  it("still pauses when storage never answers", async () => {
    const hang = () => new Promise<never>(() => undefined);
    const stuck: LocalStore = { append: hang, list: hang, getSceneHistory: hang, setSceneHistory: hang, eraseAll: hang };
    render(<Threshold feed="tiktok" store={stuck} />);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(screen.getByRole("button", { name: /changed my mind/i })).toBeTruthy();
  });

  it("still pauses when only writes fail", async () => {
    const store = new MemoryStore();
    store.append = () => Promise.reject(new Error("quota"));
    store.getSceneHistory = () => new Promise((r) => setTimeout(() => r([]), 50));
    render(<Threshold feed="tiktok" store={store} />);
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(await screen.findByRole("button", { name: /changed my mind/i })).toBeTruthy();
  });

  it("keeps the scene history when reading it fails", async () => {
    const store = new MemoryStore();
    await store.setSceneHistory(["a", "b"]);
    const read = store.getSceneHistory.bind(store);
    store.getSceneHistory = () => Promise.reject(new Error("broken"));
    render(<Threshold feed="tiktok" store={store} />);
    await screen.findByRole("button", { name: /changed my mind/i });
    expect(await read()).toEqual(["a", "b"]);
  });

  it("proceeds only after the pass is stored", async () => {
    const store = new MemoryStore();
    const seen: string[][] = [];
    const onProceed = vi.fn(() => void store.list().then((e) => seen.push(e.map((x) => x.type))));
    render(<Threshold feed="youtube" store={store} onProceed={onProceed} />);
    const open = await screen.findByRole("button", { name: /open youtube anyway/i });
    for (let i = 0; i < 10; i++) await act(() => vi.advanceTimersByTimeAsync(1000));
    fireEvent.click(open);
    fireEvent.click(open);
    await waitFor(() => expect(seen).toEqual([["attempt", "opened_anyway"]]));
    expect(onProceed).toHaveBeenCalledTimes(1);
  });

  it("still opens the feed when storage never answers", async () => {
    const hang = () => new Promise<never>(() => undefined);
    const stuck: LocalStore = { append: hang, list: hang, getSceneHistory: hang, setSceneHistory: hang, eraseAll: hang };
    const onProceed = vi.fn();
    render(<Threshold feed="tiktok" store={stuck} onProceed={onProceed} />);
    for (let i = 0; i < 11; i++) await act(() => vi.advanceTimersByTimeAsync(1000));
    fireEvent.click(screen.getByRole("button", { name: /open tiktok anyway/i }));
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(onProceed).toHaveBeenCalledTimes(1);
  });
});
