import { describe, expect, it } from "vitest";
import { thresholdFor } from "./route";

const page = "chrome-extension://id/threshold.html";

describe("thresholdFor", () => {
  it("sends a feed to the Threshold with the address to return to", () => {
    const to = "https://www.youtube.com/watch?v=a&t=1#x";
    expect(thresholdFor(to, [], 0, page)).toBe(`${page}?to=${encodeURIComponent(to)}`);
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
