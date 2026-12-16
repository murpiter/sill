import { describe, expect, it } from "vitest";
import { Tabs, proceedAddress, returnAddress, thresholdFor } from "./route";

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

describe("proceedAddress", () => {
  it("accepts only a feed address", () => {
    expect(proceedAddress({ proceed: "https://www.tiktok.com/" })).toBe("https://www.tiktok.com/");
    for (const m of [{ proceed: "https://evil.example/" }, { proceed: 1 }, {}, null, "https://www.tiktok.com/"])
      expect(proceedAddress(m)).toBeNull();
  });
});

describe("Tabs", () => {
  const yt = "https://www.youtube.com/";

  it("checks entering a feed, not moving inside it, and again after leaving", () => {
    const tabs = new Tabs();
    expect(tabs.beforeNavigate(1, yt, false)).toBe(true);
    tabs.committed(1, yt);
    expect(tabs.beforeNavigate(1, "https://m.youtube.com/shorts/x", false)).toBe(false);
    expect(tabs.beforeNavigate(1, "https://www.tiktok.com/", false)).toBe(true);
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.beforeNavigate(1, yt, false)).toBe(true);
  });

  it("checks a feed reached through a redirect, once", () => {
    const tabs = new Tabs();
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.committed(1, yt)).toBe(true);
    expect(tabs.committed(1, "https://www.youtube.com/watch?v=a")).toBe(false);
    expect(tabs.beforeNavigate(2, yt, false)).toBe(true);
    expect(tabs.committed(2, yt)).toBe(false);
  });

  it("lets the Threshold's own navigation through once", () => {
    const tabs = new Tabs();
    tabs.letThrough(1);
    expect(tabs.beforeNavigate(1, yt, false)).toBe(false);
    expect(tabs.committed(1, yt)).toBe(false);
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.beforeNavigate(1, yt, false)).toBe(true);
  });

  it("drops an unused let-through once the tab goes elsewhere", () => {
    const tabs = new Tabs();
    tabs.letThrough(1);
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.beforeNavigate(1, yt, false)).toBe(true);
  });

  it("checks a prerendered feed when it is shown, even after the worker slept", () => {
    const tabs = new Tabs();
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.beforeNavigate(1, yt, true)).toBe(false);
    const woken = new Tabs(tabs.snapshot());
    expect(woken.updated(1, yt)).toBe(true);
    expect(woken.updated(1, yt)).toBe(false);
  });

  it("drops a prerender that was never shown", () => {
    const tabs = new Tabs();
    tabs.beforeNavigate(1, yt, true);
    tabs.committed(1, "https://www.google.com/");
    expect(tabs.updated(1, yt)).toBe(false);
    expect(tabs.snapshot().prerendered).toEqual({});
  });

  it("ignores a prerender inside the feed the tab is already in", () => {
    const tabs = new Tabs();
    tabs.committed(1, yt);
    tabs.beforeNavigate(1, "https://www.youtube.com/watch?v=a", true);
    expect(tabs.updated(1, "https://www.youtube.com/watch?v=a")).toBe(false);
  });

  it("forgets closed tabs", () => {
    const tabs = new Tabs();
    tabs.committed(1, yt);
    tabs.letThrough(1);
    tabs.forget(1);
    expect(tabs.snapshot()).toEqual({ where: {}, prerendered: {}, letThrough: [] });
  });
});
