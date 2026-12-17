import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LocalStore } from "@sill/core";
import { MemoryStore } from "@sill/core/testing";
import { Threshold } from "./Threshold";
import { WORLDS_BY_ID } from "./worlds";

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

  it("can be declined", async () => {
    await changeMind(new MemoryStore());
    fireEvent.click(await screen.findByRole("button", { name: /just sit/i }));
    expect(screen.queryByRole("button", { name: /warm apple/i })).toBeNull();
  });
});
