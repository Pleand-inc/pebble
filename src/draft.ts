import { numberOfAProduct, price, revision } from "pebble/src/numbers";
import type { NumberOfAProduct, Price, Revision } from "pebble/src/numbers";
import { offerOrNone, place, textOfAServer } from "pebble/src/protocol";
import * as z from "zod/mini";

function orNone<Schema extends z.ZodMiniType>(schema: Schema) {
  return z.catch(z.optional(schema), undefined);
}

const whereItHolds = {
  reach: z.literal(["page", "everywhere"]),
  pages: z.optional(z.array(z.string())),
};

const look = z.object({
  target: z.literal("look"),
  selector: z.string(),
  looks: z.record(z.string(), z.string()),
  within: z.optional(z.string()),
  ...whereItHolds,
});

export type Look = z.infer<typeof look>;

const replacement = z.object({
  target: z.literal(["text", "image"]),
  selector: z.string(),
  from: z.string(),
  to: z.string(),
  ...whereItHolds,
});

export type Replacement = z.infer<typeof replacement>;

const move = z.object({
  target: z.literal("move"),
  selector: z.string(),
  into: z.string(),
  before: z.optional(z.string()),
  ...whereItHolds,
});

const removal = z.object({
  target: z.literal("remove"),
  selector: z.string(),
  ...whereItHolds,
});

export type ChangeOfAPlace = z.infer<typeof move> | z.infer<typeof removal>;

const product = z.object({
  target: z.literal("product"),
  number: z.custom<NumberOfAProduct>(numberOfAProduct.is),
  name: z.optional(z.string()),
  price: z.optional(z.custom<Price>(price.is)),
  summary: z.optional(z.string()),
});

export type ChangeOfAProduct = z.infer<typeof product>;

export const state = z.discriminatedUnion("target", [
  look,
  replacement,
  move,
  removal,
  product,
]);

export type State = z.infer<typeof state>;

const change = z.object({
  id: z.string(),
  conversation: orNone(z.string()),
  words: z.string(),
  page: z.string(),
  name: orNone(z.string()),
  by: orNone(z.string()),
  states: z.array(z.unknown()),
  merged: z.optional(z.unknown()),
});

export type Change = z.infer<typeof change>;

const turn = z.object({
  id: z.string(),
  words: z.string(),
  by: orNone(z.string()),
  state: z.string(),
  text: orNone(z.string()),
});

export type Turn = z.infer<typeof turn>;

const talkOfADraft = z.object({
  conversation: z.string(),
  page: z.string(),
  name: orNone(z.string()),
  place: orNone(place),
  settled: z.boolean(),
  turns: z.array(turn),
});

export type TalkOfADraft = z.infer<typeof talkOfADraft>;

const stateOfAStep = z.literal(["waiting", "working", "done", "failed"]);

export type StateOfAStep = z.infer<typeof stateOfAStep>;

const work = z.object({
  state: z.literal(["working", "done", "stopped"]),
  steps: z.array(z.object({ text: z.string(), state: stateOfAStep })),
  text: orNone(textOfAServer),
  offer: offerOrNone,
});

export type Work = z.infer<typeof work>;

export const draft = z.object({
  revision: z.custom<Revision>(revision.is),
  changes: z.array(change),
  talks: z.array(talkOfADraft),
  offer: offerOrNone,
  whyNoOffer: orNone(textOfAServer),
  merge: orNone(work),
});

export type Draft = z.infer<typeof draft>;

export function isOnTheSite({ merged = null }: Change) {
  return merged !== null && merged !== false;
}

export function changesThatWait({ changes }: Draft) {
  return changes.filter((each) => !isOnTheSite(each));
}
