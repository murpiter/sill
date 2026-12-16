import { DEFAULT_SETTINGS, FEED_HOSTS, IdbStore, lookbackStart, soon } from "@sill/core";
import { Tabs, proceedAddress, thresholdFor, type TabsState } from "./route";

const store = new IdbStore();
const page = chrome.runtime.getURL("threshold.html");

// The worker sleeps when idle; tab state lives in session storage, which outlives it but not the browser.
const tabs = chrome.storage.session
  .get("tabs")
  .then(({ tabs }) => new Tabs(tabs as Partial<TabsState> | undefined))
  .catch(() => new Tabs());

async function update<T>(change: (t: Tabs) => T): Promise<T> {
  const t = await tabs;
  const result = change(t);
  chrome.storage.session.set({ tabs: t.snapshot() }).catch(() => undefined);
  return result;
}

async function check(go: boolean, tabId: number, address: string) {
  if (!go) return;
  const now = Date.now();
  const events = (await soon(store.list(lookbackStart(now, DEFAULT_SETTINGS)))) ?? [];
  const target = thresholdFor(address, events, now, page);
  if (target) await chrome.tabs.update(tabId, { url: target });
}

chrome.webNavigation.onBeforeNavigate.addListener(
  ({ tabId, frameType, documentLifecycle, url }) => {
    if (frameType !== "outermost_frame") return;
    void update((t) => t.beforeNavigate(tabId, url, documentLifecycle === "prerender")).then((go) => check(go, tabId, url));
  },
  { url: Object.values(FEED_HOSTS).map((hostSuffix) => ({ hostSuffix })) },
);

chrome.webNavigation.onCommitted.addListener(({ tabId, frameId, url }) => {
  if (frameId === 0) void update((t) => t.committed(tabId, url)).then((go) => check(go, tabId, url));
});

chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  if (url) void update((t) => t.updated(tabId, url)).then((go) => check(go, tabId, url));
});

chrome.tabs.onRemoved.addListener((tabId) => void update((t) => t.forget(tabId)));

// The Threshold page asks before it replaces itself with the feed, so Back never returns to it.
chrome.runtime.onMessage.addListener((message: unknown, sender, respond) => {
  const tabId = sender.tab?.id;
  if (sender.id !== chrome.runtime.id || !proceedAddress(message) || tabId === undefined) return;
  void update((t) => t.letThrough(tabId)).finally(() => respond(true));
  return true;
});

chrome.action.onClicked.addListener(() => void chrome.tabs.create({ url: page }));
