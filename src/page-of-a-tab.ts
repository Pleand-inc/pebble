import type { TabId } from "pebble/src/conversation";

export interface PageOfATab {
  address: string;
  loadedAt: string;
}

function lookAtThePage() {
  return {
    address: location.href,
    loadedAt: new Date(performance.timeOrigin).toISOString(),
  } satisfies PageOfATab;
}

export async function pageOf(tabId: TabId) {
  const seen = await chrome.scripting
    .executeScript({
      target: { tabId },
      func: lookAtThePage,
      injectImmediately: true,
    })
    .catch(() => []);
  return seen[0]?.result;
}
