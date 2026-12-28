import { addressToOpen, answer, picked } from "pebble/src/protocol";
import type { Offer } from "pebble/src/protocol";
import * as z from "zod/mini";

export const outcome = z.discriminatedUnion("kind", [
  ...answer.def.options,
  z.object({
    kind: z.literal([
      "sending",
      "unreachable",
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
  accepts?: Offer | undefined;
  isPressed?: boolean | undefined;
}

const press = z.object({
  kind: z.literal("press"),
  at: z.string(),
  offer: z.string(),
});

export type Press = z.infer<typeof press>;

const see = z.object({ kind: z.literal("see"), address: addressToOpen });

export const messageOfAPage = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("send"), words: z.string(), picked }),
  press,
  see,
  z.object({
    kind: z.literal([
      "look",
      "go-on",
      "forget",
      "sign-in",
      "connect",
      "open-the-chat",
    ]),
  }),
]);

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
