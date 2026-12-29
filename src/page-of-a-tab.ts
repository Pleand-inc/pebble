import type { TabId } from "pebble/src/conversation";
import type { Bytes } from "pebble/src/numbers";
import type { Pebble } from "pebble/src/pebble";
import type { Seen } from "pebble/src/seen";

export interface PageOfATab {
  address: string;
  loadedAt: string;
}

declare global {
  var pebble: Pebble | undefined;
  var eyesOfPebble: { seenOfThePage: (room: Bytes) => Seen } | undefined;
}

function lookAtThePage() {
  return {
    address: location.href,
    loadedAt: new Date(performance.timeOrigin).toISOString(),
  } satisfies PageOfATab;
}

function readThePage(room: Bytes) {
  return (globalThis.pebble ?? globalThis.eyesOfPebble)?.seenOfThePage(room);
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

export async function seenOn(tabId: TabId, room: Bytes) {
  const target = { tabId };
  const read = await chrome.scripting
    .executeScript({ target, files: ["eyes.js"] })
    .then(() =>
      chrome.scripting.executeScript({
        target,
        func: readThePage,
        args: [room],
      }),
    )
    .catch(() => []);
  return read[0]?.result;
}
