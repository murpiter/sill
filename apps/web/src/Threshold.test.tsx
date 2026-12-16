import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@sill/core";
import { Threshold } from "./Threshold";

describe("Threshold", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("lets you change your mind at once and gates 'open anyway' behind the pause", async () => {
    const store = new MemoryStore();
    render(<Threshold feed="tiktok" store={store} />);
    const open = await screen.findByRole<HTMLButtonElement>("button", { name: /open tiktok anyway/i });
    expect(open.disabled).toBe(true);

    for (let i = 0; i < 10; i++) await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(open.disabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: /changed my mind/i }));
    await screen.findByText(/good choice/i);
    expect((await store.list()).map((e) => e.type)).toEqual(["attempt", "changed_mind"]);
  });

  it("lets the feed through while a pass is active and records no attempt", async () => {
    const store = new MemoryStore();
    const now = Date.now();
    await store.append({ type: "opened_anyway", feed: "youtube", at: now, passUntil: now + 60_000 });
    render(<Threshold feed="youtube" store={store} />);
    await screen.findByText(/still open/i);
    expect((await store.list()).filter((e) => e.type === "attempt")).toEqual([]);
  });
});
