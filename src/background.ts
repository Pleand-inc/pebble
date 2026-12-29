import { answerToAPage } from "pebble/src/answers-to-a-page";
import type { PageThatAsks } from "pebble/src/answers-to-a-page";
import { forgetTheTab } from "pebble/src/conversation";
import type { TabId } from "pebble/src/conversation";
import { beginWithAnotherServer } from "pebble/src/kept-drafts";
import { answerToTheChat } from "pebble/src/requests";
import { messageOfAPage, messageOfTheChat } from "pebble/src/standing";
import { forgetWhereItIsOn, setTheScripts } from "pebble/src/staying-on";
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

function answerInAPage(received: unknown, page: PageThatAsks) {
  const { data } = messageOfAPage.safeParse(received);
  return data && answerToAPage(data, page);
}

function answerInTheChat(received: unknown, address: string) {
  const { data } = messageOfTheChat.safeParse(received);
  const { origin, searchParams } = new URL(address);
  if (data === undefined || origin !== location.origin) return undefined;
  return answerToTheChat(data, Number(searchParams.get("tab")));
}

function answerFor(
  received: unknown,
  { tab, url: address = "" }: chrome.runtime.MessageSender,
) {
  if (!URL.canParse(address)) return undefined;
  return tab?.id === undefined
    ? answerInTheChat(received, address)
    : answerInAPage(received, { tab: tab.id, address });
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
  void forgetWhereItIsOn(tab);
});

chrome.storage.local.onChanged.addListener(({ server }) => {
  if (server !== undefined) void beginWithAnotherServer();
});

for (const changed of [
  chrome.permissions.onAdded,
  chrome.permissions.onRemoved,
  chrome.runtime.onInstalled,
])
  changed.addListener(() => {
    void setTheScripts();
  });
