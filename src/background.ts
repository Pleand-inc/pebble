import { words } from "pebble/src/words";

async function turnOnOrOffIn(tabId: NonNullable<chrome.tabs.Tab["id"]>) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["page.js"],
    });
  } catch {
    await chrome.action.setBadgeText({ tabId, text: "!" });
    await chrome.action.setTitle({ tabId, title: words.refusedPage });
  }
}

chrome.action.onClicked.addListener(({ id }) => {
  if (id !== undefined) void turnOnOrOffIn(id);
});
