import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PROGRAM_DAYS, type LocalStore } from "@sill/core";
import { MemoryStore } from "@sill/core/testing";
import { Program } from "./Program";
import { PROGRAM } from "./program-days";

const DAY = 86_400_000;

describe("Program", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("has content for every day", () => {
    expect(PROGRAM).toHaveLength(PROGRAM_DAYS);
  });

  it("shows what finished worlds left on the sill", async () => {
    const store = new MemoryStore();
    for (const at of [1, 2]) await store.append({ type: "world_done", world: "warm-apple", at });
    await store.append({ type: "world_done", world: "retired" as never, at: 3 });
    render(<Program store={store} />);
    expect(await screen.findByText(/warm apple ×2/i)).toBeTruthy();
  });

  it("starts on day one and marks the day done once", async () => {
    const store = new MemoryStore();
    render(<Program store={store} />);
    expect(await screen.findByText("Day 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Done for today" }));
    const done = await screen.findByRole<HTMLButtonElement>("button", { name: /see you tomorrow/i });
    expect(done.disabled).toBe(true);
    expect((await store.list()).map((e) => e.type)).toEqual(["day_done"]);
  });

  it("carries on after missed days without losing progress", async () => {
    const store = new MemoryStore();
    const now = Date.now();
    await store.append({ type: "day_done", at: now - 9 * DAY });
    await store.append({ type: "day_done", at: now - 5 * DAY });
    render(<Program store={store} />);
    expect(await screen.findByText("Day 3")).toBeTruthy();
    expect(screen.getByRole("img", { name: "2 of 30 days done" })).toBeTruthy();
  });

  it("still marks the day when storage fails", async () => {
    const fail = () => Promise.reject(new Error("quota"));
    const broken: LocalStore = { append: fail, list: fail, getSceneHistory: fail, setSceneHistory: fail, eraseAll: fail };
    render(<Program store={broken} />);
    expect(await screen.findByText("Day 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Done for today" }));
    expect(await screen.findByRole("img", { name: "1 of 30 days done" })).toBeTruthy();
  });

  it("moves on when the page comes back on a new day", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 1, 12));
    const store = new MemoryStore();
    render(<Program store={store} />);
    fireEvent.click(await screen.findByRole("button", { name: "Done for today" }));
    await screen.findByRole("button", { name: /see you tomorrow/i });
    vi.setSystemTime(Date.now() + DAY);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await screen.findByText("Day 2")).toBeTruthy();
  });

  it("keeps a marked day when a read finishes after it", async () => {
    const store = new MemoryStore();
    render(<Program store={store} />);
    const button = await screen.findByRole("button", { name: "Done for today" });
    let answer: (e: []) => void = () => undefined;
    store.list = () => new Promise((r) => (answer = r));
    document.dispatchEvent(new Event("visibilitychange"));
    fireEvent.click(button);
    answer([]);
    expect(await screen.findByRole("img", { name: "1 of 30 days done" })).toBeTruthy();
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByRole("img", { name: "1 of 30 days done" })).toBeTruthy();
  });
});
