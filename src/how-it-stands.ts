import type { Outcome, Standing } from "pebble/src/standing";
import type { Act } from "pebble/src/tooltip";
import { words } from "pebble/src/words";

type KindOfThePage = "empty" | "replaced";

type Kind = Outcome["kind"] | KindOfThePage;

export interface Shown extends Omit<Standing, "outcome"> {
  outcome: Outcome | { kind: KindOfThePage };
}

export interface Around {
  address: string | undefined;
  hasLeftForAnotherTab: boolean;
}

export const acts = {
  empty: "send",
  sending: "stop",
  working: "stop",
  said: "send",
  changed: "reload",
  "signed-out": "signIn",
  "not-allowed": "send",
  failed: "send",
  unreachable: "send",
  unreadable: "send",
  "no-server": "connect",
  "no-access": "connect",
  disconnected: "send",
  stopped: "send",
  replaced: "reload",
} as const satisfies Record<Kind, Act>;

const sentencesOnceBack = new Map<Kind, string>([
  ["signed-out", words.sentences.onceSignedIn],
  ["no-server", words.sentences.onceConnected],
  ["no-access", words.sentences.onceConnected],
]);

const gotNoAnswer = new Set<Kind>(["unreachable", "unreadable"]);

function withoutItsFragment(address: string | undefined) {
  return address?.split("#")[0];
}

export function isOfAnotherPage(
  { outcome, page }: Shown,
  address: string | undefined,
) {
  return (
    outcome.kind === "changed" &&
    withoutItsFragment(page) !== withoutItsFragment(address)
  );
}

export function sentenceOf(
  shown: Shown,
  { address, hasLeftForAnotherTab }: Around,
) {
  const { kind } = shown.outcome;
  if (shown.isWaiting && gotNoAnswer.has(kind)) return words.sentences.askingOn;
  if (isOfAnotherPage(shown, address)) return words.sentences.changedElsewhere;
  const onceBack =
    hasLeftForAnotherTab && !shown.isWaiting
      ? sentencesOnceBack.get(kind)
      : undefined;
  return onceBack ?? words.sentences[kind];
}

export function textOf({ outcome }: Shown) {
  return "text" in outcome ? outcome.text : undefined;
}
