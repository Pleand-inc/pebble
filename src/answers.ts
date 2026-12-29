import { draft } from "pebble/src/draft";
import {
  addressToOpen,
  offerOrNone,
  refused,
  textOfAServer,
} from "pebble/src/protocol";
import * as z from "zod/mini";

const draftOfAnAnswer = z.catch(z.union([draft, z.literal(refused)]), refused);

const howTheDraftCame = z.literal(["drawn", refused]);

function kindsWith<Kept extends z.ZodMiniType>(kept: Kept) {
  const atAnEnd = {
    see: z.optional(
      z.catch(z.union([addressToOpen, z.literal(refused)]), refused),
    ),
    offer: offerOrNone,
    kept: z.optional(kept),
  };
  return [
    z.object({ kind: z.literal("working") }),
    z.object({ kind: z.literal("said"), text: textOfAServer, ...atAnEnd }),
    z.object({
      kind: z.literal(["changed", "not-allowed", "failed"]),
      text: z.optional(textOfAServer),
      ...atAnEnd,
    }),
    z.object({ kind: z.literal("signed-out"), signIn: z.string() }),
  ] as const;
}

export const answer = z.discriminatedUnion("kind", kindsWith(draftOfAnAnswer));

export type Answer = z.infer<typeof answer>;

export const answerAboutADraft = z.discriminatedUnion("kind", [
  ...kindsWith(draftOfAnAnswer),
  z.object({ kind: z.literal("kept"), kept: draftOfAnAnswer }),
]);

export const kindsOfAnOutcome = kindsWith(howTheDraftCame);
