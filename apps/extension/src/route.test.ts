import { describe, expect, it } from "vitest";
import { Tabs, returnAddress, thresholdFor } from "./route";

const page = "chrome-extension://id/threshold.html";

describe("thresholdFor", () => {
  it("sends a feed to the Threshold with the address to return to", () => {
    const to = "https://www.youtube.com/watch?v=a&t=1#x";
    expect(thresholdFor(to, [], 0, page)).toBe(`${page}?to=${encodeURIComponent(to)}`);
    expect(returnAddress(new URL(thresholdFor(to, [], 0, page) ?? "").search)).toEqual({ to, feed: "youtube" });
  });

  it("lets everything else through", () => {
    expect(thresholdFor("https://example.com/", [], 0, page)).toBeNull();
    expect(thresholdFor("https://youtube.com.example.com/", [], 0, page)).toBeNull();
  });

  it("lets the feed through while its pass is open", () => {
    const pass = { type: "opened_anyway", feed: "tiktok", at: 0, passUntil: 60_000 } as const;
    expect(thresholdFor("https://www.tiktok.com/", [pass], 1000, page)).toBeNull();
    expect(thresholdFor("https://www.instagram.com/", [pass], 1000, page)).not.toBeNull();
  });
});

describe("returnAddress", () => {
  it("refuses anything that is not a feed", () => {
    for (const to of ["https://evil.example/", "http://www.youtube.com/", "javascript:alert(1)", ""])
      expect(returnAddress(`?to=${encodeURIComponent(to)}`)).toBeNull();
    expect(returnAddress("")).toBeNull();
  });
});

describe("Tabs", () => {
  it("checks entering a feed from anywhere else, but not moving inside it", () => {
    const tabs = new Tabs();
    expect(tabs.entering(1, "https://www.youtube.com/")).toBe(true);
    tabs.committed(1, "https://www.youtube.com/");
    expect(tabs.entering(1, "https://m.youtube.com/shorts/x")).toBe(false);
    expect(tabs.entering(1, "https://www.tiktok.com/")).toBe(true);
    expect(tabs.entering(2, "https://www.youtube.com/")).toBe(true);
  });

  it("checks again after the tab has left the feed", () => {
    const tabs = new Tabs();
    tabs.committed(1, "https://www.youtube.com/");
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.entering(1, "https://www.youtube.com/")).toBe(true);
  });

  it("survives the worker sleeping through its snapshot", () => {
    const tabs = new Tabs();
    tabs.committed(1, "https://www.instagram.com/");
    const woken = new Tabs(tabs.snapshot());
    expect(woken.entering(1, "https://www.instagram.com/reels/")).toBe(false);
    woken.forget(1);
    expect(woken.entering(1, "https://www.instagram.com/")).toBe(true);
  });
});
