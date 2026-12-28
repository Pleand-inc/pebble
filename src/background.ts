import { words } from "pebble/src/words";

const usual = { mark: "", title: chrome.runtime.getManifest().name };
const refused = { mark: "!", title: words.refusedPage };

async function pressIn(tabId: NonNullable<chrome.tabs.Tab["id"]>) {
  const { mark, title } = await chrome.scripting
    .executeScript({ target: { tabId }, files: ["page.js"] })
    .then(
      () => usual,
      () => refused,
    );
  await chrome.action.setBadgeText({ tabId, text: mark });
  await chrome.action.setTitle({ tabId, title });
}

chrome.action.onClicked.addListener(({ id }) => {
  if (id !== undefined) void pressIn(id);
});
