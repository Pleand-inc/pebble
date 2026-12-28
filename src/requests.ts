import { endsTheRequest } from "pebble/src/ends-of-a-request";
import { pathOfTheRequests, picked } from "pebble/src/protocol";
import { ask, currentServer } from "pebble/src/server";
import { outcome } from "pebble/src/standing";
import type { Message, Outcome, Standing } from "pebble/src/standing";
import * as z from "zod/mini";

const request = z.object({
  id: z.string(),
  words: z.string(),
  picked,
  server: z.optional(z.string()),
  isTaken: z.boolean(),
  outcome,
});

type Request = z.infer<typeof request>;

type TabId = NonNullable<chrome.tabs.Tab["id"]>;

const goesOn = new Set<Outcome["kind"]>(["sending", "working"]);

const goesOnOnceTaken = new Set<Outcome["kind"]>([
  "unreachable",
  "unreadable",
  "signed-out",
  "no-access",
]);

function keyOf(tab: TabId) {
  return `request of the tab ${tab}` as const;
}

async function requestOf(tab: TabId) {
  const key = keyOf(tab);
  const kept = await chrome.storage.session.get(key);
  return request.safeParse(kept[key]).data;
}

function keep(tab: TabId, kept: Request) {
  return chrome.storage.session.set({ [keyOf(tab)]: kept });
}

function standingOf(sent: Request) {
  const { kind } = sent.outcome;
  return {
    outcome: sent.outcome,
    isWaiting: goesOn.has(kind) || (sent.isTaken && goesOnOnceTaken.has(kind)),
    words: sent.words,
    page: sent.picked.page,
  } satisfies Standing;
}

function askAbout(
  { id, words, picked: { page, part }, isTaken }: Request,
  server: string,
) {
  return isTaken
    ? ask(server, `${pathOfTheRequests}/${id}`, {})
    : ask(server, pathOfTheRequests, { id, page, part, words });
}

async function outcomeAt(server: string | undefined, sent: Request) {
  if (sent.isTaken && sent.server !== server)
    return { kind: "disconnected" } satisfies Outcome;
  if (server === undefined) return { kind: "no-server" } satisfies Outcome;
  return askAbout(sent, server);
}

async function goOnWith(tab: TabId, sent: Request) {
  const server = await currentServer();
  const next = await outcomeAt(server, sent);
  const kept = await requestOf(tab);
  if (kept?.id !== sent.id) return undefined;
  if (endsTheRequest(kept.outcome)) return standingOf(kept);
  const delivered = {
    id: sent.id,
    words: sent.words,
    picked: sent.picked,
    server,
    isTaken: kept.isTaken || next.kind === "working",
    outcome: next,
  } satisfies Request;
  await keep(tab, delivered);
  return standingOf(delivered);
}

async function send(tab: TabId, sent: Pick<Request, "words" | "picked">) {
  const made = {
    id: crypto.randomUUID(),
    words: sent.words,
    picked: sent.picked,
    isTaken: false,
    outcome: { kind: "sending" },
  } satisfies Request;
  await keep(tab, made);
  return goOnWith(tab, made);
}

export function forget(tab: TabId) {
  return chrome.storage.session.remove(keyOf(tab));
}

async function openTheSignIn(
  { index, windowId }: chrome.tabs.Tab,
  sent: Request,
) {
  if (sent.outcome.kind !== "signed-out") return;
  await chrome.tabs.create({
    url: sent.outcome.signIn,
    index: index + 1,
    windowId,
  });
}

export async function answerTo(message: Message, tab: chrome.tabs.Tab) {
  const { id } = tab;
  if (id === undefined) return undefined;
  if (message.kind === "send") return send(id, message);
  if (message.kind === "forget") return forget(id);
  if (message.kind === "connect") return chrome.runtime.openOptionsPage();
  const sent = await requestOf(id);
  if (sent === undefined) return undefined;
  if (message.kind === "sign-in") return openTheSignIn(tab, sent);
  return message.kind === "look" ? standingOf(sent) : goOnWith(id, sent);
}
