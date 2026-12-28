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

export const message = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("send"), words: z.string(), picked }),
  z.object({
    kind: z.literal(["look", "go-on", "forget", "sign-in", "connect"]),
  }),
]);

export type Message = z.infer<typeof message>;
