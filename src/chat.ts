import {
  conversationOf,
  keyOfTheConversation,
  keyOfTheDraft,
  readConversation,
  requestsOfTheChat,
} from "pebble/src/conversation";
import type { Conversation, Request } from "pebble/src/conversation";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import { pageOf } from "pebble/src/page-of-a-tab";
import type { PageOfATab } from "pebble/src/page-of-a-tab";
import { Scrolling } from "pebble/src/scrolling";
import { sheetOf } from "pebble/src/sheets";
import { ShownRequest } from "pebble/src/shown-request";
import type { ActOfTheChat } from "pebble/src/shown-request";
import type { MessageOfTheChat } from "pebble/src/standing";
import { words } from "pebble/src/words";

import look from "pebble/src/chat.css";
import controls from "pebble/src/controls.css";
import lookOfWhatIsOffered from "pebble/src/offered.css";
import ofEachPage from "pebble/src/pages.css";

const tab = Number(new URLSearchParams(location.search).get("tab"));

const header = document.createElement("header");
const title = document.createElement("h1");
const beginningAnew = document.createElement("button");
const main = document.createElement("main");
const log = document.createElement("div");
const seeingTheAnswer = document.createElement("button");
const form = document.createElement("form");
const label = document.createElement("label");
const field = document.createElement("textarea");
const sentence = document.createElement("output");
const sending = document.createElement("button");

const scrolling = new Scrolling(log, seeingTheAnswer);
const shown = new Map<string, ShownRequest>();
const askedAbout = new Set<string>();

let kept: Conversation | undefined;
let page: PageOfATab | undefined;
let isSending = false;
let heldDownAt: EventTarget | null | undefined;

async function tell(message: MessageOfTheChat) {
  return chrome.runtime
    .sendMessage<MessageOfTheChat, boolean | null>(message)
    .catch(() => null);
}

const actsAt = {
  signIn: (id) => tell({ kind: "sign-in", id }),
  connect: () => tell({ kind: "connect" }),
  reload: () => chrome.tabs.reload(tab),
  stop: (id) => tell({ kind: "stop", id }),
  sendAgain: (id) => tell({ kind: "send-again", id }),
} satisfies Record<ActOfTheChat, (id: string) => Promise<unknown>>;

async function askOn(id: string) {
  if (shown.get(id)?.isWaiting !== true) {
    askedAbout.delete(id);
    return;
  }
  askedAbout.add(id);
  await tell({ kind: "go-on", id });
  setTimeout(() => void askOn(id), pauseBeforeAQuestion);
}

function showRequest(request: Request) {
  const before = shown.get(request.id);
  const wasWaiting = before?.isWaiting === true;
  const now =
    before ??
    new ShownRequest(request, {
      press: (act) => void actsAt[act](request.id),
      see: (address) => void tell({ kind: "see", address }),
      accept: ({ id }) =>
        void tell({ kind: "press", at: request.id, offer: id }),
      takeTheFocus: () => log.focus({ preventScroll: true }),
    });
  now.show(request, page);
  if (before === undefined) {
    shown.set(request.id, now);
    log.append(now.element);
    scrolling.bring(now.isWaiting ? now.element : now.answer);
  }
  if (now.isWaiting && !askedAbout.has(request.id)) void askOn(request.id);
  if (!now.isWaiting && wasWaiting) scrolling.tellOf(now.answer);
}

function draw() {
  const requests = kept === undefined ? [] : requestsOfTheChat(kept);
  const ids = new Set(requests.map(({ id }) => id));
  scrolling.noticeThePlace();
  for (const [id, { element }] of shown)
    if (!ids.has(id)) {
      shown.delete(id);
      element.remove();
    }
  if (requests.length === 0) scrolling.forget();
  for (const request of requests) showRequest(request);
}

async function lookAtThePage() {
  page = await pageOf(tab);
  draw();
}

function keepTheDraft() {
  void chrome.storage.session.set({ [keyOfTheDraft(tab)]: field.value });
}

async function send() {
  const written = field.value;
  field.focus();
  if (written.trim() === "") {
    sentence.textContent = words.sentences.empty;
    return;
  }
  if (isSending) return;
  isSending = true;
  const isSent = await tell({ kind: "send", words: written });
  isSending = false;
  if (isSent === false) sentence.textContent = words.chat.unseenPage;
  if (isSent !== true) return;
  sentence.textContent = "";
  if (field.value === written) field.value = "";
  keepTheDraft();
}

function takeNoSecondPress(event: MouseEvent) {
  if (event.detail < 2) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

function takeNoKeyHeldDown(event: KeyboardEvent) {
  if (!event.repeat) heldDownAt = event.target;
  else if (
    event.key === "Enter" &&
    (event.target instanceof HTMLButtonElement || heldDownAt !== event.target)
  )
    event.preventDefault();
}

function noticeAPress(event: MouseEvent | KeyboardEvent) {
  for (const { offered } of shown.values()) offered.notice(event);
}

async function begin() {
  const key = keyOfTheDraft(tab);
  const draft = (await chrome.storage.session.get(key))[key];
  field.value = typeof draft === "string" ? draft : "";
  document.body.append(header, main, form);
  field.focus();
  kept = await conversationOf(tab);
  draw();
  await lookAtThePage();
}

document.adoptedStyleSheets = [
  controls,
  ofEachPage,
  look,
  lookOfWhatIsOffered,
].map(sheetOf);
title.textContent = words.chat.title;
beginningAnew.type = "button";
beginningAnew.className = "second";
beginningAnew.textContent = words.chat.beginAnew;
header.append(title, beginningAnew);
log.className = "log";
log.role = "log";
log.ariaLabel = words.chat.log;
log.tabIndex = 0;
seeingTheAnswer.type = "button";
seeingTheAnswer.className = "newer";
seeingTheAnswer.textContent = words.chat.seeTheAnswer;
main.append(log, seeingTheAnswer);
label.htmlFor = "words";
label.textContent = words.chat.field;
field.id = "words";
sending.textContent = words.acts.send;
form.append(label, field, sentence, sending);

for (const kind of ["mousedown", "mouseup", "keydown", "keyup"] as const)
  addEventListener(kind, noticeAPress, { capture: true });
addEventListener("click", takeNoSecondPress, { capture: true });
addEventListener("keydown", takeNoKeyHeldDown, { capture: true });
form.addEventListener("submit", (event) => {
  event.preventDefault();
  void send();
});
field.addEventListener("input", () => {
  sentence.textContent = "";
  keepTheDraft();
});
beginningAnew.addEventListener("click", () => {
  void tell({ kind: "begin-anew" });
  sentence.textContent = "";
  field.focus();
});
chrome.tabs.onUpdated.addListener((updated) => {
  if (updated === tab) void lookAtThePage();
});
chrome.storage.session.onChanged.addListener((changes) => {
  const change = changes[keyOfTheConversation(tab)];
  if (change === undefined) return;
  kept = readConversation(change.newValue);
  draw();
  void lookAtThePage();
});

void begin();
