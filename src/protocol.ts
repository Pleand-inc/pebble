import { share } from "pebble/src/numbers";
import type { Share } from "pebble/src/numbers";
import * as z from "zod/mini";

z.config({ jitless: true });

export const pathOfTheRequests = "/pebble/v1/requests";

export const pathOfTheDraft = "/pebble/v1/kept";

export const pathToUndo = "/pebble/v1/changes/undo";

export const pathToSettle = "/pebble/v1/talks/settle";

export const refused = "refused";

export const textOfAServer = z
  .string()
  .check(z.maxLength(10_000), z.regex(/\S/u, "holds no letter"));

const holdsWhatIsSeen = z.regex(
  /[^\s\p{C}\p{Default_Ignorable_Code_Point}]/u,
  "holds nothing that is seen",
);

const hidesNothing = z.regex(
  /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+$/u,
  "holds a character that is not seen",
);

function isOfTheWeb(address: string) {
  return /^https?:\/\//iu.test(address) && URL.canParse(address);
}

export const addressToOpen = z
  .string()
  .check(z.maxLength(2_000), z.refine(isOfTheWeb));

export const offer = z.object({
  id: z.string().check(z.maxLength(200), holdsWhatIsSeen),
  label: z.string().check(z.maxLength(20), holdsWhatIsSeen, hidesNothing),
  text: z.string().check(z.maxLength(300), holdsWhatIsSeen),
});

export type Offer = z.infer<typeof offer>;

export const pressed = z.extend(offer, { madeBy: z.optional(z.string()) });

export const offerOrNone = z.optional(
  z.catch(z.union([offer, z.literal(refused)]), refused),
);

export const place = z.object({
  selector: z.string(),
  at: z.object({
    x: z.custom<Share>(share.is),
    y: z.custom<Share>(share.is),
  }),
});

export type Place = z.infer<typeof place>;

export const talk = z.object({ conversation: z.string(), place });

export type Talk = z.infer<typeof talk>;

export const part = z.object({
  tag: z.string(),
  attributes: z.record(z.string(), z.string()),
  path: z.array(z.string()),
  text: z.string(),
  html: z.string(),
});

export type Part = z.infer<typeof part>;

export const picked = z.object({ page: z.string(), part });

export type Picked = z.infer<typeof picked>;
