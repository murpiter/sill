import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LocalStore } from "@sill/core";
import { MemoryStore } from "@sill/core/testing";
import { Program } from "./Program";

const DAY = 86_400_000;

describe("Program", () => {
  afterEach(cleanup);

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
    expect(screen.getByRole("list", { name: "2 of 30 days done" })).toBeTruthy();
  });

  it("still marks the day when storage fails", async () => {
    const fail = () => Promise.reject(new Error("quota"));
    const broken: LocalStore = { append: fail, list: fail, getSceneHistory: fail, setSceneHistory: fail, eraseAll: fail };
    render(<Program store={broken} />);
    expect(await screen.findByText("Day 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Done for today" }));
    expect(await screen.findByRole("list", { name: "1 of 30 days done" })).toBeTruthy();
  });

  it("moves on when the page comes back on a new day", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const store = new MemoryStore();
    render(<Program store={store} />);
    fireEvent.click(await screen.findByRole("button", { name: "Done for today" }));
    await screen.findByRole("button", { name: /see you tomorrow/i });
    vi.setSystemTime(Date.now() + DAY);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await screen.findByText("Day 2")).toBeTruthy();
    vi.useRealTimers();
  });
});
