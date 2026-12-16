import { DEFAULT_SETTINGS, FEED_HOSTS, IdbStore, feedOf, lookbackStart, soon } from "@sill/core";
import { Tabs, thresholdFor, type Where } from "./route";

const store = new IdbStore();
const page = chrome.runtime.getURL("threshold.html");
/** Tabs the Threshold just let through, and tabs holding a prerendered feed that may be shown. */
const letThrough = new Set<number>();
const prerendered = new Set<number>();

// The worker sleeps when idle; where each tab is lives in session storage, which outlives it but not the browser.
const tabs = chrome.storage.session.get("tabs").then(({ tabs }) => new Tabs((tabs ?? {}) as Where));
const save = (t: Tabs) => chrome.storage.session.set({ tabs: t.snapshot() });

async function check(tabId: number, address: string) {
  if (letThrough.delete(tabId)) return;
  if (!prerendered.delete(tabId) && !(await tabs).entering(tabId, address)) return;
  const now = Date.now();
  const events = (await soon(store.list(lookbackStart(now, DEFAULT_SETTINGS)))) ?? [];
  const target = thresholdFor(address, events, now, page);
  if (target) await chrome.tabs.update(tabId, { url: target });
}

chrome.webNavigation.onBeforeNavigate.addListener(
  ({ tabId, frameType, documentLifecycle, url }) => {
    if (frameType !== "outermost_frame") return;
    if (documentLifecycle === "prerender") return void prerendered.add(tabId);
    void check(tabId, url);
  },
  { url: Object.values(FEED_HOSTS).map((hostSuffix) => ({ hostSuffix })) },
);

chrome.webNavigation.onCommitted.addListener(({ tabId, frameId, url }) => {
  if (frameId === 0) void tabs.then((t) => (t.committed(tabId, url), save(t)));
});

// A prerendered feed is shown without a new navigation; its address change is the only signal.
chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  if (url && feedOf(url) && prerendered.has(tabId)) void check(tabId, url);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  letThrough.delete(tabId);
  prerendered.delete(tabId);
  void tabs.then((t) => (t.forget(tabId), save(t)));
});

chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  const to = (message as { proceed?: unknown } | null)?.proceed;
  const tabId = sender.tab?.id;
  if (sender.id !== chrome.runtime.id || typeof to !== "string" || !feedOf(to) || tabId === undefined) return;
  letThrough.add(tabId);
  void chrome.tabs.update(tabId, { url: to });
});
