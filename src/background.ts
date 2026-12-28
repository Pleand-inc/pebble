import { forgetTheTab } from "pebble/src/conversation";
import type { TabId } from "pebble/src/conversation";
import { answerToAPage, answerToTheChat } from "pebble/src/requests";
import { messageOfAPage, messageOfTheChat } from "pebble/src/standing";
import { words } from "pebble/src/words";

const usual = { mark: "", title: chrome.runtime.getManifest().name };
const refused = { mark: "!", title: words.refusedPage };

async function pressIn(tabId: TabId) {
  const { mark, title } = await chrome.scripting
    .executeScript({ target: { tabId }, files: ["page.js"] })
    .then(
      () => usual,
      () => refused,
    );
  await chrome.action.setBadgeText({ tabId, text: mark });
  await chrome.action.setTitle({ tabId, title });
}

async function openTheChat(tabId: TabId) {
  void chrome.sidePanel.setOptions({
    tabId,
    path: `chat.html?tab=${tabId}` as const,
    enabled: true,
  });
  await chrome.sidePanel.open({ tabId });
}

function answerInAPage(received: unknown, tab: TabId) {
  const { data } = messageOfAPage.safeParse(received);
  if (data === undefined) return undefined;
  return data.kind === "open-the-chat"
    ? openTheChat(tab)
    : answerToAPage(data, tab);
}

function answerInTheChat(received: unknown, address: string) {
  const { data } = messageOfTheChat.safeParse(received);
  const { origin, searchParams } = new URL(address);
  if (data === undefined || origin !== location.origin) return undefined;
  return answerToTheChat(data, Number(searchParams.get("tab")));
}

function answerFor(
  received: unknown,
  { tab, url = "" }: chrome.runtime.MessageSender,
) {
  if (tab?.id !== undefined) return answerInAPage(received, tab.id);
  return URL.canParse(url) ? answerInTheChat(received, url) : undefined;
}

chrome.action.onClicked.addListener(({ id }) => {
  if (id !== undefined) void pressIn(id);
});

chrome.runtime.onMessage.addListener((received, sender, respond) => {
  const answered = answerFor(received, sender);
  if (answered === undefined) return false;
  void answered.then(respond);
  return true;
});

chrome.tabs.onRemoved.addListener((tab) => {
  void forgetTheTab(tab);
});
