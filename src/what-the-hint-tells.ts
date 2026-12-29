import type { Notice } from "pebble/src/draft-of-the-page";
import type { ActOfTheHint, Telling } from "pebble/src/hint";
import type { WhyNot } from "pebble/src/standing";
import { words } from "pebble/src/words";

export const nothingToTell = { sentence: "" } as const satisfies Telling;

export const toldWhenReplaced = {
  sentence: words.sentences.replaced,
  acts: ["reload"],
} as const satisfies Telling;

const actsAfter = new Map<string, ActOfTheHint>([
  ["signed-out", "signIn"],
  ["no-access", "connect"],
  ["no-server", "connect"],
] satisfies [WhyNot["kind"], ActOfTheHint][]);

const sentences = new Map<string, string>(Object.entries(words.whyNot));

function actsFor({ kind }: WhyNot, isOfTheQuestion: boolean) {
  const act = actsAfter.get(kind);
  if (act !== undefined) return [act];
  const mayHelpToAskAgain = isOfTheQuestion && kind !== "said";
  return mayHelpToAskAgain ? (["askAgain"] as const) : [];
}

export function toldOf(notice: Notice) {
  if (notice.kind === "took-back")
    return {
      sentence: `${words.hints.tookBack} · ${notice.words}` as const,
    } satisfies Telling;
  if (notice.kind === "took-nothing-back")
    return { sentence: words.hints.tookNothingBack } satisfies Telling;
  const { whyNot, isOfTheQuestion } = notice;
  return {
    sentence: sentences.get(whyNot.kind) ?? "",
    text: "text" in whyNot ? whyNot.text : undefined,
    acts: actsFor(whyNot, isOfTheQuestion),
  } satisfies Telling;
}
