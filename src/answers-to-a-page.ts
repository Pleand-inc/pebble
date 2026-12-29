import { conversationOf, requestIn, standingOf } from "pebble/src/conversation";
import type { Request, TabId } from "pebble/src/conversation";
import {
  askForTheDraft,
  draftKnownAt,
  settle,
  takeBack,
} from "pebble/src/kept-drafts";
import { refused } from "pebble/src/protocol";
import type { Offer } from "pebble/src/protocol";
import {
  forgetInTheTooltip,
  goOnWith,
  openBeside,
  openTheSignIn,
  press,
  pressInTheList,
  requestsThatWereLeft,
  sendFromTheTooltip,
  takeUp,
} from "pebble/src/requests";
import { currentServer, isOf } from "pebble/src/server";
import type {
  HowItBegins,
  MessageOfAPage,
  MessageWithMore,
  MessageWithoutMore,
  Standing,
} from "pebble/src/standing";
import {
  askChromeForTheAccessTo,
  askNoMoreFor,
  howItMayStay,
  isOnIn,
  turnOffIn,
  turnOnIn,
} from "pebble/src/staying-on";

export interface PageThatAsks {
  tab: TabId;
  address: string;
}

function originOf({ address }: PageThatAsks) {
  return new URL(address).origin;
}

async function told(
  request: Request | undefined | Promise<Request | undefined>,
) {
  const made = await request;
  return (made && standingOf(made)) satisfies Standing | undefined;
}

async function requestInTheTooltip({ tab }: PageThatAsks) {
  const kept = await conversationOf(tab);
  return requestIn(kept, kept?.inTheTooltip);
}

async function offerOfTheDraft({ address }: PageThatAsks, id: string) {
  const kept = await draftKnownAt(address);
  return [kept?.offer, kept?.merge?.offer].find(
    (each): each is Offer =>
      each !== undefined && each !== refused && each.id === id,
  );
}

async function pressAtTheList(page: PageThatAsks, id: string) {
  const offer = await offerOfTheDraft(page, id);
  return offer && told(pressInTheList(page.tab, page.address, offer));
}

async function openTheSignInAt({ tab }: PageThatAsks, address: string) {
  const server = await currentServer();
  if (server !== undefined && isOf(server, address))
    await openBeside(tab, address);
}

async function openTheChat({ tab: tabId }: PageThatAsks) {
  void chrome.sidePanel.setOptions({
    tabId,
    path: `chat.html?tab=${tabId}` as const,
    enabled: true,
  });
  await chrome.sidePanel.open({ tabId });
}

const answers = {
  look: async (page) => {
    const request = await requestInTheTooltip(page);
    return request?.sent.talk === undefined ? told(request) : undefined;
  },
  "go-on": async (page) => {
    const request = await requestInTheTooltip(page);
    return request && told(goOnWith(page.tab, request.id));
  },
  forget: async ({ tab }) => {
    await forgetInTheTooltip(tab);
  },
  "sign-in": async (page) =>
    openTheSignIn(page.tab, await requestInTheTooltip(page)),
  connect: () => chrome.runtime.openOptionsPage(),
  "open-the-chat": openTheChat,
  left: async ({ tab }) => (await requestsThatWereLeft(tab)).map(standingOf),
  begin: async (page) =>
    ({
      isOn: await isOnIn(page.tab, originOf(page)),
      kept: await draftKnownAt(page.address),
    }) satisfies HowItBegins,
  "turned-on": async (page) => {
    await turnOnIn(page.tab, originOf(page));
    return howItMayStay(originOf(page));
  },
  "turned-off": (page) => turnOffIn(page.tab, originOf(page)),
  "ask-for-the-draft": ({ address }) => askForTheDraft(address),
  allow: (page) => askChromeForTheAccessTo(originOf(page)),
  decline: (page) => askNoMoreFor(originOf(page)),
} satisfies Record<
  MessageWithoutMore["kind"],
  (page: PageThatAsks) => Promise<unknown>
>;

function sendTheWords(
  tab: TabId,
  { picked, words, talk, seen }: Extract<MessageWithMore, { kind: "send" }>,
) {
  const { page, part } = picked;
  return told(
    sendFromTheTooltip(tab, {
      page,
      words,
      part,
      textOfThePart: part.text,
      talk,
      seen,
    }),
  );
}

function answerToMore(message: MessageWithMore, page: PageThatAsks) {
  const { tab, address } = page;
  if (message.kind === "send") return sendTheWords(tab, message);
  if (message.kind === "press") return told(press(tab, message, true));
  if (message.kind === "see") return openBeside(tab, message.address);
  if (message.kind === "sign-in-at")
    return openTheSignInAt(page, message.address);
  if (message.kind === "undo") return takeBack(address, message.change);
  if (message.kind === "settle") return settle(address, message.conversation);
  if (message.kind === "press-in-the-list")
    return pressAtTheList(page, message.offer);
  return told(
    message.kind === "follow"
      ? goOnWith(tab, message.id)
      : takeUp(tab, message.id),
  );
}

function isWithoutMore(message: MessageOfAPage): message is MessageWithoutMore {
  return message.kind in answers;
}

export function answerToAPage(message: MessageOfAPage, page: PageThatAsks) {
  return isWithoutMore(message)
    ? answers[message.kind](page)
    : answerToMore(message, page);
}
