import { answerTo, forget } from "pebble/src/requests";
import { message } from "pebble/src/standing";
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

chrome.runtime.onMessage.addListener((received, { tab }, respond) => {
  const { data } = message.safeParse(received);
  if (tab === undefined || data === undefined) return false;
  void answerTo(data, tab).then(respond);
  return true;
});

chrome.tabs.onRemoved.addListener((tab) => {
  void forget(tab);
});
