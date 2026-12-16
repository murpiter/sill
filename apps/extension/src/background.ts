import { DEFAULT_SETTINGS, FEED_HOSTS, IdbStore, feedOf, lookbackStart, readSoon } from "@sill/core";
import { Tabs, thresholdFor } from "./route";

const store = new IdbStore();
const page = chrome.runtime.getURL("threshold.html");
const tabs = new Tabs();

async function check(tabId: number, address: string) {
  if (!tabs.entering(tabId, address)) return;
  const now = Date.now();
  const events = (await readSoon(store.list(lookbackStart(now, DEFAULT_SETTINGS)))) ?? [];
  const target = thresholdFor(address, events, now, page);
  if (target) await chrome.tabs.update(tabId, { url: target });
}

chrome.webNavigation.onBeforeNavigate.addListener(
  ({ tabId, frameType, documentLifecycle, url }) => {
    if (frameType === "outermost_frame" && documentLifecycle !== "prerender") void check(tabId, url);
  },
  { url: Object.values(FEED_HOSTS).map((hostSuffix) => ({ hostSuffix })) },
);

// A prerendered feed is shown without a new navigation; its address change is the only signal.
chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  if (url) void check(tabId, url);
});

chrome.tabs.onRemoved.addListener((tabId) => tabs.forget(tabId));

chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  const to = (message as { proceed?: unknown } | null)?.proceed;
  const tabId = sender.tab?.id;
  if (sender.id !== chrome.runtime.id || typeof to !== "string" || !feedOf(to) || tabId === undefined) return;
  tabs.letThrough(tabId, to);
  void chrome.tabs.update(tabId, { url: to });
});
