import * as z from "zod/mini";

z.config({ jitless: true });

export const pathOfTheRequests = "/pebble/v1/requests";

const textOfAServer = z
  .string()
  .check(z.maxLength(10_000), z.regex(/\S/u, "holds no letter"));

export const answer = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("working") }),
  z.object({ kind: z.literal("said"), text: textOfAServer }),
  z.object({ kind: z.literal("changed"), text: z.optional(textOfAServer) }),
  z.object({ kind: z.literal("signed-out"), signIn: z.string() }),
  z.object({ kind: z.literal("not-allowed"), text: z.optional(textOfAServer) }),
  z.object({ kind: z.literal("failed"), text: z.optional(textOfAServer) }),
]);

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
