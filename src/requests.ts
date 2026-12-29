import { answer } from "pebble/src/answers";
import {
  changeTheConversation,
  conversationOf,
  newConversation,
  openOfferAt,
  requestIn,
  standingOf,
  withLeft,
  withoutWhatWasSeen,
  withProgress,
  withTheTalkTakenUp,
  withThePress,
} from "pebble/src/conversation";
import type {
  Conversation,
  Progress,
  Request,
  Sent,
  TabId,
} from "pebble/src/conversation";
import { endsTheRequest } from "pebble/src/ends-of-a-request";
import { keepsADraftFor, takeWhatAnAnswerKeeps } from "pebble/src/kept-drafts";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import { pageOf, seenOn } from "pebble/src/page-of-a-tab";
import { pathOfTheRequests } from "pebble/src/protocol";
import type { Offer } from "pebble/src/protocol";
import { ask, currentServer } from "pebble/src/server";
import { roomBeside } from "pebble/src/size-of-a-body";
import type { MessageOfTheChat, Outcome, Press } from "pebble/src/standing";

const underWay = new Map<string, Promise<Request | undefined>>();

function bodyOf({ id, conversation: ofTheTab, sent }: Request) {
  const { page, part, words, accepts, talk, seen } = sent;
  const conversation = talk?.conversation ?? ofTheTab;
  return accepts === undefined
    ? { id, conversation, page, part, words, place: talk?.place, seen }
    : { id, conversation, page, accepts: accepts.id };
}

function askAbout(request: Request, server: string) {
  const address = `${server}${pathOfTheRequests}` as const;
  return request.progress.isTaken
    ? ask(`${address}/${request.id}`, {}, answer)
    : ask(address, bodyOf(request), answer);
}

async function outcomeAt(server: string | undefined, request: Request) {
  const { isTaken, server: before } = request.progress;
  const { accepts, page } = request.sent;
  if (isTaken && before !== server)
    return { kind: "disconnected" } satisfies Outcome;
  if (server === undefined) return { kind: "no-server" } satisfies Outcome;
  if (accepts !== undefined && accepts.madeBy !== server)
    return { kind: "other-server" } satisfies Outcome;
  return takeWhatAnAnswerKeeps(await askAbout(request, server), page, server);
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

async function sendAnew(tab: TabId, request: Request) {
  await moveOn(tab, request.id, {
    isTaken: false,
    outcome: { kind: "sending" },
  });
  return askNow(tab, request);
}

function askAboutAPress(tab: TabId, request: Request) {
  if (!standingOf(request).isWaiting) return request;
  return request.progress.isTaken
    ? askNow(tab, request)
    : moveOn(tab, request.id, {
        isTaken: false,
        outcome: { kind: "unreachable" },
      });
}

async function takeAStep(tab: TabId, id: string) {
  const request = requestIn(await conversationOf(tab), id);
  if (request === undefined || endsTheRequest(request.progress.outcome))
    return request;
  if (wasJustAnswered(request.progress) && standingOf(request).isWaiting)
    return request;
  if (request.sent.accepts !== undefined) return askAboutAPress(tab, request);
  return standingOf(request).isWaiting
    ? askNow(tab, request)
    : sendAnew(tab, request);
}

function underWayAs(id: string, begin: () => Promise<Request | undefined>) {
  const before = underWay.get(id);
  if (before !== undefined) return before;
  const step = begin().finally(() => underWay.delete(id));
  underWay.set(id, step);
  return step;
}

export function goOnWith(tab: TabId, id: string) {
  return underWayAs(id, () => takeAStep(tab, id));
}

function withARequest(kept: Conversation, id: string, sent: Sent) {
  return [
    ...kept.requests.slice(0, -1).map(withoutWhatWasSeen),
    ...kept.requests.slice(-1),
    {
      id,
      conversation: kept.value,
      sent,
      progress: { isTaken: false, outcome: { kind: "sending" } },
    },
  ] satisfies Request[];
}

function neverReachedADraft(kept: Conversation, id: string) {
  const { inTheTooltip } = kept;
  const request = requestIn(kept, id);
  return (
    request?.id === inTheTooltip &&
    request?.sent.talk === undefined &&
    request?.progress.outcome.kind === "signed-out" &&
    !request.progress.isTaken
  );
}

function withoutTheWordsOfNobody(kept: Conversation) {
  return {
    ...kept,
    requests: kept.requests.filter(({ id }) => !neverReachedADraft(kept, id)),
  } satisfies Conversation;
}

export async function sendFromTheTooltip(tab: TabId, sent: Sent) {
  const id = crypto.randomUUID();
  await changeTheConversation(tab, (before = newConversation()) => {
    const kept =
      sent.talk === undefined ? before : withoutTheWordsOfNobody(before);
    return {
      value: kept.value,
      requests: withARequest(kept, id, sent),
      inTheTooltip: id,
    };
  });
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
  const page = (await pageOf(tab))?.address;
  if (page === undefined) return false;
  const seen = (await keepsADraftFor(page))
    ? await seenOn(tab, roomBeside({ page, words }))
    : undefined;
  await sendFromTheChat(tab, { page, words, seen: seen && { ...seen } });
  return true;
}

function pressAnew(tab: TabId, { at }: Press, isInTheTooltip: boolean) {
  const id = crypto.randomUUID();
  return underWayAs(id, async () => {
    const changed = await changeTheConversation(tab, (kept) => {
      const pressed = kept && withThePress(kept, id, at);
      return pressed && isInTheTooltip
        ? { ...pressed, inTheTooltip: id }
        : pressed;
    });
    const made = requestIn(changed, id);
    return made && askNow(tab, made);
  });
}

function pressAgain(tab: TabId, id: string) {
  return underWayAs(id, async () => {
    const request = requestIn(await conversationOf(tab), id);
    if (request === undefined || standingOf(request).isWaiting) return request;
    return endsTheRequest(request.progress.outcome)
      ? request
      : sendAnew(tab, request);
  });
}

export async function press(
  tab: TabId,
  message: Press,
  isInTheTooltip: boolean,
) {
  const { at, offer } = message;
  const request = requestIn(await conversationOf(tab), at);
  if (request === undefined) return undefined;
  if (openOfferAt(request)?.id === offer)
    return pressAnew(tab, message, isInTheTooltip);
  return request.sent.accepts?.id === offer ? pressAgain(tab, at) : undefined;
}

function isAPressInTheList({ isLeft, sent }: Request) {
  return isLeft === true && sent.talk === undefined;
}

export async function pressInTheList(tab: TabId, page: string, offer: Offer) {
  const made = crypto.randomUUID();
  const madeBy = await currentServer();
  const changed = await changeTheConversation(
    tab,
    (kept = newConversation()) => {
      const isPressed = kept.requests.some(
        (each) =>
          isAPressInTheList(each) &&
          each.sent.accepts?.id === offer.id &&
          !endsTheRequest(each.progress.outcome),
      );
      if (isPressed) return kept;
      const sent = { page, words: "", accepts: { ...offer, madeBy } };
      return withLeft(
        { ...kept, requests: withARequest(kept, made, sent) },
        made,
      );
    },
  );
  const pressed = changed?.requests.findLast(
    (each) => isAPressInTheList(each) && each.sent.accepts?.id === offer.id,
  );
  if (pressed === undefined) return undefined;
  return pressed.id === made
    ? underWayAs(made, () => askNow(tab, pressed))
    : pressAgain(tab, pressed.id);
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

export function forgetInTheTooltip(tab: TabId) {
  return changeTheConversation(tab, (kept) => {
    if (kept?.inTheTooltip === undefined) return undefined;
    const { value, requests } = withoutWaiting(kept, kept.inTheTooltip);
    return { value, requests };
  });
}

async function leaveTheTooltip(tab: TabId) {
  await changeTheConversation(tab, (kept) => {
    const request = requestIn(kept, kept?.inTheTooltip);
    return kept === undefined || request?.sent.talk === undefined
      ? undefined
      : withLeft(kept, request.id);
  });
}

export async function requestsThatWereLeft(tab: TabId) {
  await leaveTheTooltip(tab);
  const kept = await conversationOf(tab);
  return (kept?.requests ?? []).filter(
    (each) =>
      each.isLeft === true &&
      !(isAPressInTheList(each) && endsTheRequest(each.progress.outcome)),
  );
}

export async function takeUp(tab: TabId, id: string) {
  const changed = await changeTheConversation(
    tab,
    (kept) => kept && withTheTalkTakenUp(kept, id),
  );
  return requestIn(changed, id);
}

function beginAnew(tab: TabId) {
  return changeTheConversation(tab, (kept) => {
    if (kept === undefined) return undefined;
    const { inTheTooltip, requests } = kept;
    return {
      value: newConversation().value,
      requests: requests.filter(
        (each) =>
          each.id === inTheTooltip ||
          each.isLeft === true ||
          openOfferAt(each) !== undefined,
      ),
      inTheTooltip,
    };
  });
}

async function sendAgain(tab: TabId, id: string) {
  const request = requestIn(await conversationOf(tab), id);
  if (request === undefined || request.sent.accepts !== undefined) return;
  if (endsTheRequest(request.progress.outcome))
    await sendFromTheChat(tab, request.sent);
  else void goOnWith(tab, id);
}

export async function openBeside(tab: TabId, address: string) {
  const { index, windowId } = await chrome.tabs.get(tab);
  await chrome.tabs.create({ url: address, index: index + 1, windowId });
}

export async function openTheSignIn(tab: TabId, request: Request | undefined) {
  if (request?.progress.outcome.kind !== "signed-out") return;
  await openBeside(tab, request.progress.outcome.signIn);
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

export async function answerToTheChat(message: MessageOfTheChat, tab: TabId) {
  if (message.kind === "send") return sendAboutThePage(tab, message.words);
  if ("id" in message) await actsOnARequest[message.kind](tab, message.id);
  else if (message.kind === "press") await press(tab, message, false);
  else if (message.kind === "see") await openBeside(tab, message.address);
  else if (message.kind === "connect") await chrome.runtime.openOptionsPage();
  else await beginAnew(tab);
  return undefined;
}
