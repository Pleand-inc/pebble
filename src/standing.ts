import { kindsOfAnOutcome } from "pebble/src/answers";
import type { Draft } from "pebble/src/draft";
import { addressToOpen, picked, talk } from "pebble/src/protocol";
import type { Offer, Talk } from "pebble/src/protocol";
import * as z from "zod/mini";

export const outcome = z.discriminatedUnion("kind", [
  ...kindsOfAnOutcome,
  z.object({
    kind: z.literal([
      "sending",
      "unreachable",
      "late",
      "unreadable",
      "no-server",
      "no-access",
      "other-server",
      "disconnected",
      "stopped",
    ]),
  }),
]);

export type Outcome = z.infer<typeof outcome>;

export interface Standing {
  id: string;
  outcome: Outcome;
  isWaiting: boolean;
  words: string;
  page: string;
  textOfThePart?: string | undefined;
  talk?: Talk | undefined;
  accepts?: Offer | undefined;
  isPressed?: boolean | undefined;
}

export type WhyNot = Outcome | { kind: "unreadable-draft" };

export interface DraftOfAnAddress {
  kept?: Draft | undefined;
  keepsADraft?: boolean | undefined;
  whyNot?: WhyNot | undefined;
  hasAccess?: boolean | undefined;
  isToAskForTheAccess?: boolean | undefined;
}

export interface HowItBegins {
  isOn: boolean;
  kept?: Draft | undefined;
}

const press = z.object({
  kind: z.literal("press"),
  at: z.string(),
  offer: z.string(),
});

export type Press = z.infer<typeof press>;

const see = z.object({ kind: z.literal("see"), address: addressToOpen });

export const seen = z.record(z.string(), z.unknown());

const messageWithoutMore = z.object({
  kind: z.literal([
    "look",
    "go-on",
    "forget",
    "sign-in",
    "connect",
    "open-the-chat",
    "left",
    "begin",
    "turned-on",
    "turned-off",
    "ask-for-the-draft",
    "allow",
    "decline",
  ]),
});

export type MessageWithoutMore = z.infer<typeof messageWithoutMore>;

const messageWithMore = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("send"),
    words: z.string(),
    picked,
    talk: z.optional(talk),
    seen: z.optional(seen),
  }),
  press,
  see,
  z.object({ kind: z.literal(["follow", "take-up"]), id: z.string() }),
  z.object({ kind: z.literal("undo"), change: z.string() }),
  z.object({ kind: z.literal("settle"), conversation: z.string() }),
  z.object({ kind: z.literal("press-in-the-list"), offer: z.string() }),
  z.object({ kind: z.literal("sign-in-at"), address: z.string() }),
]);

export type MessageWithMore = z.infer<typeof messageWithMore>;

export const messageOfAPage = z.union([messageWithoutMore, messageWithMore]);

export type MessageOfAPage = z.infer<typeof messageOfAPage>;

export const messageOfTheChat = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("send"), words: z.string() }),
  press,
  see,
  z.object({
    kind: z.literal(["go-on", "stop", "send-again", "sign-in"]),
    id: z.string(),
  }),
  z.object({ kind: z.literal(["connect", "begin-anew"]) }),
]);

export type MessageOfTheChat = z.infer<typeof messageOfTheChat>;

export type NewsForAPage =
  | { kind: "draft"; origin: string; news: DraftOfAnAddress }
  | { kind: "asked"; origin: string; hasAccess: boolean }
  | { kind: "another-server" };
