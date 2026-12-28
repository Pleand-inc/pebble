import {
  changeTheConversation,
  conversationOf,
  newConversation,
  requestIn,
  standingOf,
  withProgress,
} from "pebble/src/conversation";
import type {
  Conversation,
  Progress,
  Request,
  Sent,
  TabId,
} from "pebble/src/conversation";
import { endsTheRequest } from "pebble/src/ends-of-a-request";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import { pageOf } from "pebble/src/page-of-a-tab";
import { pathOfTheRequests } from "pebble/src/protocol";
import { ask, currentServer } from "pebble/src/server";
import type {
  MessageOfAPage,
  MessageOfTheChat,
  Outcome,
} from "pebble/src/standing";

const underWay = new Map<string, Promise<Request | undefined>>();

function askAbout({ id, conversation, sent, progress }: Request, to: string) {
  const { page, part, words } = sent;
  return progress.isTaken
    ? ask(to, `${pathOfTheRequests}/${id}`, {})
    : ask(to, pathOfTheRequests, { id, conversation, page, part, words });
}

async function outcomeAt(server: string | undefined, request: Request) {
  const { isTaken, server: before } = request.progress;
  if (isTaken && before !== server)
    return { kind: "disconnected" } satisfies Outcome;
  if (server === undefined) return { kind: "no-server" } satisfies Outcome;
  return askAbout(request, server);
}

async function moveOn(tab: TabId, id: string, next: Progress) {
  const changed = await changeTheConversation(
    tab,
    (kept) => kept && withProgress(kept, id, next),
  );
  return requestIn(changed, id);
}

function wasJustAnswered({ answeredAt }: Progress) {
  if (answeredAt === undefined) return false;
  const since = Date.now() - Date.parse(answeredAt);
  return since >= 0 && since < pauseBeforeAQuestion;
}

async function askNow(tab: TabId, request: Request) {
  const server = await currentServer();
  const next = await outcomeAt(server, request);
  return moveOn(tab, request.id, {
    server,
    isTaken: request.progress.isTaken || next.kind === "working",
    answeredAt: new Date().toISOString(),
    outcome: next,
  });
}

async function takeAStep(tab: TabId, id: string) {
  const request = requestIn(await conversationOf(tab), id);
  if (request === undefined || endsTheRequest(request.progress.outcome))
    return request;
  if (standingOf(request).isWaiting)
    return wasJustAnswered(request.progress) ? request : askNow(tab, request);
  await moveOn(tab, id, { isTaken: false, outcome: { kind: "sending" } });
  return askNow(tab, request);
}

function goOnWith(tab: TabId, id: string) {
  const before = underWay.get(id);
  if (before !== undefined) return before;
  const step = takeAStep(tab, id).finally(() => underWay.delete(id));
  underWay.set(id, step);
  return step;
}

function withARequest(kept: Conversation, id: string, sent: Sent) {
  return [
    ...kept.requests,
    {
      id,
      conversation: kept.value,
      sent,
      progress: { isTaken: false, outcome: { kind: "sending" } },
    },
  ] satisfies Request[];
}

async function sendFromTheTooltip(tab: TabId, sent: Sent) {
  const id = crypto.randomUUID();
  await changeTheConversation(tab, (kept = newConversation()) => ({
    value: kept.value,
    requests: withARequest(kept, id, sent),
    inTheTooltip: id,
  }));
  return goOnWith(tab, id);
}

async function sendFromTheChat(tab: TabId, sent: Sent) {
  const id = crypto.randomUUID();
  await changeTheConversation(tab, (kept = newConversation()) => ({
    value: kept.value,
    requests: withARequest(kept, id, sent),
    inTheTooltip: kept.inTheTooltip,
  }));
  void goOnWith(tab, id);
}

async function sendAboutThePage(tab: TabId, words: string) {
  const page = await pageOf(tab);
  if (page === undefined) return false;
  await sendFromTheChat(tab, { page: page.address, words });
  return true;
}

function withoutWaiting(kept: Conversation, id: string) {
  const request = requestIn(kept, id);
  if (request === undefined || !standingOf(request).isWaiting) return kept;
  const { server, isTaken } = request.progress;
  return withProgress(kept, id, {
    server,
    isTaken,
    outcome: { kind: "stopped" },
  });
}

function stop(tab: TabId, id: string) {
  return changeTheConversation(tab, (kept) => kept && withoutWaiting(kept, id));
}

function forgetInTheTooltip(tab: TabId) {
  return changeTheConversation(tab, (kept) => {
    if (kept?.inTheTooltip === undefined) return undefined;
    const { value, requests } = withoutWaiting(kept, kept.inTheTooltip);
    return { value, requests };
  });
}

function beginAnew(tab: TabId) {
  return changeTheConversation(tab, (kept) => {
    if (kept === undefined) return undefined;
    const { inTheTooltip, requests } = kept;
    return {
      value: newConversation().value,
      requests: requests.filter(({ id }) => id === inTheTooltip),
      inTheTooltip,
    };
  });
}

async function sendAgain(tab: TabId, id: string) {
  const request = requestIn(await conversationOf(tab), id);
  if (request === undefined) return;
  if (endsTheRequest(request.progress.outcome))
    await sendFromTheChat(tab, request.sent);
  else void goOnWith(tab, id);
}

async function openTheSignIn(tab: TabId, request: Request | undefined) {
  if (request?.progress.outcome.kind !== "signed-out") return;
  const { index, windowId } = await chrome.tabs.get(tab);
  await chrome.tabs.create({
    url: request.progress.outcome.signIn,
    index: index + 1,
    windowId,
  });
}

const actsOnARequest = {
  "go-on": goOnWith,
  stop,
  "send-again": sendAgain,
  "sign-in": async (tab, id) =>
    openTheSignIn(tab, requestIn(await conversationOf(tab), id)),
} satisfies Record<
  Extract<MessageOfTheChat, { id: string }>["kind"],
  (tab: TabId, id: string) => Promise<unknown>
>;

export async function answerToAPage(message: MessageOfAPage, tab: TabId) {
  if (message.kind === "forget") {
    await forgetInTheTooltip(tab);
    return undefined;
  }
  if (message.kind === "connect") return chrome.runtime.openOptionsPage();
  if (message.kind === "send") {
    const { words, picked } = message;
    const made = await sendFromTheTooltip(tab, {
      page: picked.page,
      words,
      part: picked.part,
      textOfThePart: picked.part.text,
    });
    return made && standingOf(made);
  }
  const kept = await conversationOf(tab);
  const request = requestIn(kept, kept?.inTheTooltip);
  if (request === undefined) return undefined;
  if (message.kind === "sign-in") return openTheSignIn(tab, request);
  if (message.kind === "look") return standingOf(request);
  const after = await goOnWith(tab, request.id);
  return after && standingOf(after);
}

export async function answerToTheChat(message: MessageOfTheChat, tab: TabId) {
  if (message.kind === "send") return sendAboutThePage(tab, message.words);
  if ("id" in message) await actsOnARequest[message.kind](tab, message.id);
  else if (message.kind === "connect") await chrome.runtime.openOptionsPage();
  else await beginAnew(tab);
  return undefined;
}
