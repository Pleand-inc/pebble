import { createServer } from "node:http";
import type { IncomingHttpHeaders, ServerResponse } from "node:http";
import { text } from "node:stream/consumers";

import { z } from "zod";

type Moment = ReturnType<typeof performance.now>;

export interface Received {
  method: string | undefined;
  path: string;
  headers: IncomingHttpHeaders;
  body: unknown;
  at: Moment;
  answeredAt?: Moment;
}

export type Reply = (
  response: ServerResponse,
  received: Received,
) => void | Promise<void>;

export function answering(body: unknown, status = 200) {
  return ((response) => {
    response
      .writeHead(status, { "content-type": "application/json" })
      .end(JSON.stringify(body));
  }) satisfies Reply;
}

export const working = answering({ kind: "working" });

export const silent = (() => undefined) satisfies Reply;

export const dropping = ((response) => {
  response.destroy();
}) satisfies Reply;

export function writing(body: string) {
  return ((response) => {
    response.writeHead(200, { "content-type": "text/html" }).end(body);
  }) satisfies Reply;
}

export function sendingOnTo(address: string) {
  return ((response) => {
    response.writeHead(307, { location: address }).end();
  }) satisfies Reply;
}

export function heldBack() {
  const { promise, resolve } = Promise.withResolvers<void>();
  return {
    letGo: resolve,
    until: (reply: Reply) =>
      (async (response, received) => {
        await promise;
        await reply(response, received);
      }) satisfies Reply,
  };
}

const sent = z.object({
  id: z.string(),
  page: z.string(),
  part: z.object({
    tag: z.string(),
    attributes: z.record(z.string(), z.string()),
    path: z.array(z.string()),
    text: z.string(),
    html: z.string(),
  }),
  words: z.string(),
});

const anySent = z.strictObject({
  id: z.uuid(),
  conversation: z.uuid(),
  page: z.string(),
  part: sent.shape.part.optional(),
  words: z.string(),
});

const press = z.strictObject({
  id: z.uuid(),
  conversation: z.uuid(),
  page: z.string(),
  accepts: z.string(),
});

const pathsAboutTheDraft = new Set([
  "/pebble/v1/kept",
  "/pebble/v1/changes/undo",
  "/pebble/v1/talks/settle",
]);

const keepsNoDraft = answering("no draft", 404);

const pathOfTheProtocol = "/pebble";
const pathOfTheRequests = "/pebble/v1/requests";

function isASending({ path }: Received) {
  return path === pathOfTheRequests;
}

function isAPress({ body }: Received) {
  return typeof body === "object" && body !== null && "accepts" in body;
}

export async function startAServer() {
  const received = new Array<Received>();
  const receivedAboutTheDraft = new Array<Received>();
  const visited = new Array<string>();
  let replies = new Array<Reply>();
  let repliesAboutTheDraft = new Array<Reply>();

  const nextReplyTo = (path: string) => {
    if (!pathsAboutTheDraft.has(path)) {
      const [reply = silent, ...others] = replies;
      if (others.length > 0) replies = others;
      return reply;
    }
    const [reply = keepsNoDraft, ...others] = repliesAboutTheDraft;
    if (others.length > 0) repliesAboutTheDraft = others;
    return reply;
  };

  const server = createServer(async (request, response) => {
    const { method, url: path = "/", headers } = request;
    const at = performance.now();
    const body = await text(request);
    response.setHeader("connection", "close");
    if (!path.startsWith(pathOfTheProtocol)) {
      visited.push(path);
      if (method === "POST")
        response.setHeader("set-cookie", `${cookie}; HttpOnly; SameSite=Lax`);
      response
        .writeHead(200, { "content-type": "text/html" })
        .end('<form method="post"><button>sign in</button></form>');
      return;
    }
    const each = {
      method,
      path,
      headers,
      body: JSON.parse(body === "" ? "null" : body),
      at,
    } satisfies Received;
    const all = pathsAboutTheDraft.has(path) ? receivedAboutTheDraft : received;
    const kept = all[all.push(each) - 1];
    response.on("finish", () => {
      if (kept !== undefined) kept.answeredAt = performance.now();
    });
    await nextReplyTo(path)(response, each);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string")
    throw new Error("the server for pebble has no port");
  const cookie = `person-${address.port}=one` as const;

  return {
    address: `http://127.0.0.1:${address.port}` as const,
    received,
    visited,
    cookie,
    receivedAboutTheDraft,
    answers(...next: Reply[]) {
      replies = next;
    },
    answersAboutTheDraft(...next: Reply[]) {
      repliesAboutTheDraft = next;
    },
    sendings: () =>
      received
        .filter((each) => isASending(each) && !isAPress(each))
        .map(({ body }) => sent.parse(body)),
    bodiesOfTheSendings: () =>
      received
        .filter((each) => isASending(each) && !isAPress(each))
        .map(({ body }) => anySent.parse(body)),
    presses: () =>
      received.filter(isAPress).map(({ body }) => press.parse(body)),
    questions: () => received.filter((each) => !isASending(each)),
    close() {
      server.closeAllConnections();
      server.close();
    },
    [Symbol.dispose]() {
      this.close();
    },
  };
}

export type ServerForPebble = Awaited<ReturnType<typeof startAServer>>;

const namesWhatItAsks = z.object({
  id: z.string().default(""),
  words: z.string().default(""),
  accepts: z.string().default(""),
});

export function answeringEach(replies: Record<string, Reply>) {
  const askedBy = new Map<string, string>();
  return ((response, received) => {
    const { id, words, accepts } = namesWhatItAsks.parse(received.body);
    const asks = words === "" ? accepts : words;
    if (asks !== "") askedBy.set(id, asks);
    const [idInThePath = ""] = received.path.split("/").slice(-1);
    const asked = asks === "" ? askedBy.get(idInThePath) : asks;
    const reply = replies[asked ?? ""] ?? silent;
    return reply(response, received);
  }) satisfies Reply;
}

export function signedInOr(server: ServerForPebble, reply: Reply) {
  const signIn = `${server.address}/login` as const;
  const toNobody = answering({ kind: "signed-out", signIn });
  return ((response, received) => {
    const { cookie = "" } = received.headers;
    return cookie.includes(server.cookie)
      ? reply(response, received)
      : toNobody(response);
  }) satisfies Reply;
}
