import { didWhatWasAsked, endsTheRequest } from "pebble/src/ends-of-a-request";
import {
  part,
  pressed,
  refused,
  talk as talkOfAPart,
} from "pebble/src/protocol";
import { outcome, seen } from "pebble/src/standing";
import type { Outcome, Standing } from "pebble/src/standing";
import * as z from "zod/mini";

export type TabId = NonNullable<chrome.tabs.Tab["id"]>;

const sent = z.object({
  page: z.string(),
  words: z.string(),
  part: z.optional(part),
  textOfThePart: z.optional(z.string()),
  talk: z.optional(talkOfAPart),
  seen: z.optional(seen),
  accepts: z.optional(pressed),
});

export type Sent = z.infer<typeof sent>;

const progress = z.object({
  server: z.optional(z.string()),
  isTaken: z.boolean(),
  answeredAt: z.optional(z.string()),
  outcome,
});

export type Progress = z.infer<typeof progress>;

const request = z.object({
  id: z.string(),
  conversation: z.string(),
  sent,
  progress,
  isPressed: z.optional(z.boolean()),
  isLeft: z.optional(z.boolean()),
});

export type Request = z.infer<typeof request>;

const conversation = z.object({
  value: z.string(),
  requests: z.array(request),
  inTheTooltip: z.optional(z.string()),
});

export type Conversation = z.infer<typeof conversation>;

const goesOn = new Set<Outcome["kind"]>(["sending", "working"]);

const goesOnOnceTaken = new Set<Outcome["kind"]>([
  "unreachable",
  "late",
  "unreadable",
  "signed-out",
  "no-access",
]);

export function keyOfTheConversation(tab: TabId) {
  return `conversation of the tab ${tab}` as const;
}

export function keyOfTheDraft(tab: TabId) {
  return `draft of the tab ${tab}` as const;
}

export function readConversation(kept: unknown) {
  return conversation.safeParse(kept).data;
}

export async function conversationOf(tab: TabId) {
  const key = keyOfTheConversation(tab);
  const kept = await chrome.storage.session.get(key);
  return readConversation(kept[key]);
}

export function withoutWhatWasSeen(asked: Request) {
  if (asked.sent.seen === undefined) return asked;
  return {
    ...asked,
    sent: { ...asked.sent, seen: undefined },
  } satisfies Request;
}

function keep(key: string, changed: Conversation) {
  return chrome.storage.session.set({ [key]: changed }).catch(() =>
    chrome.storage.session.set({
      [key]: {
        ...changed,
        requests: changed.requests.map(withoutWhatWasSeen),
      },
    }),
  );
}

export function changeTheConversation(
  tab: TabId,
  change: (kept: Conversation | undefined) => Conversation | undefined,
) {
  const key = keyOfTheConversation(tab);
  return navigator.locks.request(key, async () => {
    const changed = change(await conversationOf(tab));
    if (changed !== undefined) await keep(key, changed);
    return changed;
  });
}

export function forgetTheTab(tab: TabId) {
  const key = keyOfTheConversation(tab);
  return navigator.locks.request(key, () =>
    chrome.storage.session.remove([key, keyOfTheDraft(tab)]),
  );
}

export function newConversation() {
  return { value: crypto.randomUUID(), requests: [] } satisfies Conversation;
}

export function requestIn(
  kept: Conversation | undefined,
  id: string | undefined,
) {
  return kept?.requests.find((each) => each.id === id);
}

export function requestsOfTheChat({ value, requests }: Conversation) {
  return requests.filter((each) => each.conversation === value);
}

export function openOfferAt({
  isPressed,
  progress: { outcome: now },
}: Request) {
  if (isPressed === true || !("offer" in now)) return undefined;
  return now.offer === refused ? undefined : now.offer;
}

export function standingOf(asked: Request) {
  const { id, isPressed, progress: now } = asked;
  const { page, words, accepts, textOfThePart } = asked.sent;
  const { kind } = now.outcome;
  return {
    id,
    outcome: now.outcome,
    isWaiting: goesOn.has(kind) || (now.isTaken && goesOnOnceTaken.has(kind)),
    words,
    page,
    textOfThePart,
    talk: asked.sent.talk,
    accepts,
    isPressed,
  } satisfies Standing;
}

function withoutThePart({ page, words, textOfThePart, talk, accepts }: Sent) {
  return { page, words, textOfThePart, talk, accepts } satisfies Sent;
}

function movedOn(before: Request, next: Progress) {
  if (endsTheRequest(before.progress.outcome)) return before;
  return {
    id: before.id,
    conversation: before.conversation,
    sent: didWhatWasAsked(next.outcome)
      ? withoutThePart(before.sent)
      : before.sent,
    progress: next,
    isLeft: before.isLeft,
  } satisfies Request;
}

export function withLeft(
  { value, inTheTooltip, requests }: Conversation,
  id: string,
) {
  return {
    value,
    inTheTooltip: inTheTooltip === id ? undefined : inTheTooltip,
    requests: requests.map((each) =>
      each.id === id ? { ...each, isLeft: true } : each,
    ),
  } satisfies Conversation;
}

export function withTheTalkTakenUp(kept: Conversation, id: string) {
  const talk = requestIn(kept, id)?.sent.talk?.conversation;
  if (talk === undefined) return undefined;
  return {
    value: kept.value,
    inTheTooltip: id,
    requests: kept.requests.map((each) =>
      each.sent.talk?.conversation === talk
        ? { ...each, isLeft: undefined }
        : each,
    ),
  } satisfies Conversation;
}

export function withThePress(kept: Conversation, id: string, at: string) {
  const before = requestIn(kept, at);
  const offer = before && openOfferAt(before);
  if (before === undefined || offer === undefined) return undefined;
  const { page, talk } = before.sent;
  return {
    value: kept.value,
    inTheTooltip: kept.inTheTooltip,
    requests: [
      ...kept.requests.map((each) =>
        each.id === at ? { ...each, isPressed: true } : each,
      ),
      {
        id,
        conversation: before.conversation,
        sent: {
          page,
          words: "",
          talk,
          accepts: { ...offer, madeBy: before.progress.server },
        },
        progress: { isTaken: false, outcome: { kind: "sending" } },
      },
    ],
  } satisfies Conversation;
}

export function withProgress(kept: Conversation, id: string, next: Progress) {
  return {
    value: kept.value,
    inTheTooltip: kept.inTheTooltip,
    requests: kept.requests.map((each) =>
      each.id === id ? movedOn(each, next) : each,
    ),
  } satisfies Conversation;
}
