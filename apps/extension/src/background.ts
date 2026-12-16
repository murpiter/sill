import { DEFAULT_SETTINGS, FEED_HOSTS, IdbStore, lookbackStart, type SillEvent } from "@sill/core";
import { thresholdFor } from "./route";

const READ_TIMEOUT_MS = 500;
const store = new IdbStore();
const page = chrome.runtime.getURL("threshold.html");

function recent(now: number): Promise<SillEvent[]> {
  const timeout = new Promise<SillEvent[]>((r) => setTimeout(() => r([]), READ_TIMEOUT_MS));
  return Promise.race([store.list(lookbackStart(now, DEFAULT_SETTINGS)).catch(() => []), timeout]);
}

chrome.webNavigation.onBeforeNavigate.addListener(
  ({ tabId, frameId, url }) => {
    if (frameId !== 0) return;
    const now = Date.now();
    void recent(now).then((events) => {
      const target = thresholdFor(url, events, now, page);
      if (target) return chrome.tabs.update(tabId, { url: target });
    });
  },
  { url: Object.values(FEED_HOSTS).map((hostSuffix) => ({ hostSuffix })) },
);
