import { answer, picked } from "pebble/src/protocol";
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
      "disconnected",
      "stopped",
    ]),
  }),
]);

export type Outcome = z.infer<typeof outcome>;

export interface Standing {
  outcome: Outcome;
  isWaiting: boolean;
  words: string;
  page: string;
}

export const messageOfAPage = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("send"), words: z.string(), picked }),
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
  z.object({
    kind: z.literal(["go-on", "stop", "send-again", "sign-in"]),
    id: z.string(),
  }),
  z.object({ kind: z.literal(["connect", "begin-anew"]) }),
]);

export type MessageOfTheChat = z.infer<typeof messageOfTheChat>;
