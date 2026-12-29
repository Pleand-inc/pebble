import { endsTheRequest } from "pebble/src/ends-of-a-request";
import type { WhatIsOffered } from "pebble/src/offered";
import { refused } from "pebble/src/protocol";
import type { Outcome, Standing } from "pebble/src/standing";
import type { Act } from "pebble/src/tooltip";
import { words } from "pebble/src/words";

type KindOfThePage = "empty" | "replaced" | "pressed-in-the-chat";

type Kind = Outcome["kind"] | KindOfThePage;

export interface Shown extends Omit<Standing, "outcome" | "id"> {
  id?: string;
  outcome: Outcome | { kind: KindOfThePage };
}

export interface Around {
  address: string | undefined;
  hasLeftForAnotherTab: boolean;
}

const acts = {
  empty: "send",
  sending: "stop",
  working: "stop",
  said: "send",
  changed: "reload",
  "signed-out": "signIn",
  "not-allowed": "send",
  failed: "send",
  unreachable: "send",
  late: "send",
  unreadable: "send",
  "no-server": "connect",
  "no-access": "connect",
  "other-server": "connect",
  disconnected: "send",
  stopped: "send",
  replaced: "reload",
  "pressed-in-the-chat": "send",
} as const satisfies Record<Kind, Act>;

const onceBack = new Map<Kind, "onceSignedIn" | "onceConnected">([
  ["signed-out", "onceSignedIn"],
  ["no-server", "onceConnected"],
  ["no-access", "onceConnected"],
  ["other-server", "onceConnected"],
]);

const gotNoAnswer = new Set<Kind>(["unreachable", "late", "unreadable"]);

const sentencesOfAPress = { ...words.sentences, ...words.sentencesOfAPress };

function withoutItsFragment(address: string | undefined) {
  return address?.split("#")[0];
}

function seeOf({ outcome }: Shown) {
  return "see" in outcome ? outcome.see : undefined;
}

function cameWithADraft({ outcome }: Shown) {
  return "kept" in outcome && outcome.kept !== undefined;
}

export function actOf(shown: Shown) {
  return seeOf(shown) === undefined && !cameWithADraft(shown)
    ? acts[shown.outcome.kind]
    : "send";
}

export function isOfAnotherPage(shown: Shown, address: string | undefined) {
  return (
    shown.outcome.kind === "changed" &&
    seeOf(shown) === undefined &&
    !cameWithADraft(shown) &&
    withoutItsFragment(shown.page) !== withoutItsFragment(address)
  );
}

export function sentenceOf(
  shown: Shown,
  { address, hasLeftForAnotherTab }: Around,
) {
  const { kind } = shown.outcome;
  const see = seeOf(shown);
  if (shown.isWaiting && gotNoAnswer.has(kind)) return words.sentences.askingOn;
  if (isOfAnotherPage(shown, address)) return words.sentences.changedElsewhere;
  if (kind === "changed" && cameWithADraft(shown))
    return words.sentences.onlyChanged;
  if (kind === "changed" && see !== undefined)
    return see === refused
      ? words.sentences.onlyChanged
      : words.sentences.changedAtAnAddress;
  const sentences =
    shown.accepts === undefined ? words.sentences : sentencesOfAPress;
  const isBack = hasLeftForAnotherTab && !shown.isWaiting;
  return sentences[(isBack ? onceBack.get(kind) : undefined) ?? kind];
}

export function textOf({ outcome }: Shown) {
  return "text" in outcome ? outcome.text : undefined;
}

export function offeredBy(shown: Shown) {
  const { outcome, isWaiting, accepts, isPressed = false } = shown;
  const hasEnded = endsTheRequest(outcome);
  const offerOfTheAnswer = "offer" in outcome ? outcome.offer : undefined;
  return {
    see: seeOf(shown),
    offer: hasEnded || isWaiting ? offerOfTheAnswer : accepts,
    isPressed,
  } satisfies WhatIsOffered;
}
