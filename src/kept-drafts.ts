import { plain } from "code-checks/values/kind";
import { answer, answerAboutADraft } from "pebble/src/answers";
import { draft } from "pebble/src/draft";
import type { Draft } from "pebble/src/draft";
import {
  pathOfTheDraft,
  pathToSettle,
  pathToUndo,
  refused,
} from "pebble/src/protocol";
import { ask, currentServer } from "pebble/src/server";
import type {
  DraftOfAnAddress,
  NewsForAPage,
  Outcome,
  WhyNot,
} from "pebble/src/standing";
import {
  forgetWhatWasAsked,
  howItMayStay,
  tabsWithPebble,
} from "pebble/src/staying-on";
import * as z from "zod/mini";

const known = z.object({
  server: z.string(),
  kept: z.optional(draft),
  wasToldWhyNot: z.optional(z.boolean()),
});

type Known = z.infer<typeof known>;

type Answer = Awaited<ReturnType<typeof ask<typeof answer>>>;

type AnswerAboutADraft = Awaited<
  ReturnType<typeof ask<typeof answerAboutADraft>>
>;

const beginningOfAKey = "draft at ";

const outsideOfTheProtocol = new Set<AnswerAboutADraft["kind"]>([
  "unreadable",
  "working",
  "changed",
]);

function keyFor(origin: string) {
  return `${beginningOfAKey}${origin}` as const;
}

async function tellThePages(news: NewsForAPage) {
  const tabs = await tabsWithPebble();
  const told = tabs.filter(
    ({ origins }) => news.kind !== "draft" || origins.includes(news.origin),
  );
  await Promise.allSettled(
    told.map(({ tab }) => chrome.tabs.sendMessage(tab, news)),
  );
}

async function knownAt(origin: string, server: string) {
  const key = keyFor(origin);
  const kept = await chrome.storage.session.get(key);
  const read = known.safeParse(kept[key]).data;
  return read?.server === server ? read : undefined;
}

function isOlder(one: Draft | undefined, other: Draft | undefined) {
  return (
    one !== undefined &&
    other !== undefined &&
    plain(one.revision) < plain(other.revision)
  );
}

function keep(origin: string, next: Known) {
  const key = keyFor(origin);
  return navigator.locks.request(key, async () => {
    const before = await knownAt(origin, next.server);
    if (isOlder(next.kept, before?.kept)) return before;
    if ((await currentServer()) !== next.server) return undefined;
    await chrome.storage.session.set({ [key]: next });
    return next;
  });
}

async function takeTheDraft(origin: string, server: string, kept: Draft) {
  const newest = (await keep(origin, { server, kept }))?.kept;
  if (newest !== undefined)
    await tellThePages({
      kind: "draft",
      origin,
      news: { kept: newest, keepsADraft: true },
    });
  return newest;
}

async function noteThatNoneIsKept(
  origin: string,
  before: Known,
  answered: AnswerAboutADraft,
) {
  const wasTold = before.wasToldWhyNot === true;
  const isSaid = answered.kind === "said";
  await keep(origin, {
    server: before.server,
    wasToldWhyNot: wasTold || isSaid,
  });
  return {
    keepsADraft: false,
    whyNot:
      isSaid && !wasTold ? { kind: "said", text: answered.text } : undefined,
  } satisfies DraftOfAnAddress;
}

function whyNotOf(answered: AnswerAboutADraft) {
  if (answered.kind === "kept")
    return { kind: "unreadable-draft" } satisfies WhyNot;
  if (outsideOfTheProtocol.has(answered.kind))
    return { kind: "unreadable" } satisfies WhyNot;
  return withoutItsDraft(answered);
}

async function askAbout(page: string, path: string, body: object) {
  const { origin } = new URL(page);
  const server = await currentServer();
  if (server === undefined)
    return { keepsADraft: false } satisfies DraftOfAnAddress;
  const answered = await ask(
    `${server}${path}`,
    { page, ...body },
    answerAboutADraft,
  );
  if (answered.kind === "kept" && answered.kept !== refused)
    return {
      kept: await takeTheDraft(origin, server, answered.kept),
      keepsADraft: true,
      ...(await howItMayStay(origin)),
    } satisfies DraftOfAnAddress;
  const before = (await knownAt(origin, server)) ?? { server };
  const saysThatNoneIsKept =
    answered.kind === "said" || outsideOfTheProtocol.has(answered.kind);
  if (before.kept === undefined && saysThatNoneIsKept)
    return noteThatNoneIsKept(origin, before, answered);
  return {
    kept: before.kept,
    keepsADraft: before.kept === undefined ? undefined : true,
    whyNot: whyNotOf(answered),
  } satisfies DraftOfAnAddress;
}

type AnswerOfAnOutcome = Exclude<AnswerAboutADraft, { kind: "kept" }>;

type EndOfARequest = "said" | "changed" | "not-allowed" | "failed";

const endsOfARequest = new Set<string>([
  "said",
  "changed",
  "not-allowed",
  "failed",
] satisfies EndOfARequest[]);

function mayKeep(
  answered: AnswerOfAnOutcome,
): answered is Extract<AnswerOfAnOutcome, { kind: EndOfARequest }> {
  return endsOfARequest.has(answered.kind);
}

function withoutItsDraft(answered: AnswerOfAnOutcome) {
  if (!mayKeep(answered)) return answered satisfies Outcome;
  if (answered.kept === undefined)
    return { ...answered, kept: undefined } satisfies Outcome;
  return {
    ...answered,
    kept: answered.kept === refused ? refused : "drawn",
  } satisfies Outcome;
}

function withoutItsFragment(address: string | undefined) {
  return address?.split("#")[0];
}

function withoutThePageItself(outcome: Outcome, page: string) {
  if (!("see" in outcome)) return outcome;
  return withoutItsFragment(outcome.see) === withoutItsFragment(page)
    ? { ...outcome, see: undefined }
    : outcome;
}

export async function takeWhatAnAnswerKeeps(
  answered: Answer,
  page: string,
  server: string,
) {
  const outcome = withoutItsDraft(answered);
  if (!("kept" in answered) || answered.kept === undefined) return outcome;
  const { origin } = new URL(page);
  if (answered.kept === refused)
    await tellThePages({
      kind: "draft",
      origin,
      news: { whyNot: { kind: "unreadable-draft" } },
    });
  else await takeTheDraft(origin, server, answered.kept);
  return withoutThePageItself(outcome, page);
}

export function askForTheDraft(page: string) {
  return askAbout(page, pathOfTheDraft, {});
}

export function takeBack(page: string, change: string) {
  return askAbout(page, pathToUndo, { change });
}

export function settle(page: string, conversation: string) {
  return askAbout(page, pathToSettle, { conversation });
}

async function knownOf(page: string) {
  const server = await currentServer();
  return server === undefined
    ? undefined
    : knownAt(new URL(page).origin, server);
}

export async function draftKnownAt(page: string) {
  return (await knownOf(page))?.kept;
}

export async function keepsADraftFor(page: string) {
  const before = await knownOf(page);
  if (before !== undefined) return before.kept !== undefined;
  return (await askForTheDraft(page)).keepsADraft === true;
}

export async function beginWithAnotherServer() {
  const kept = await chrome.storage.session.get(null);
  await chrome.storage.session.remove(
    Object.keys(kept).filter((key) => key.startsWith(beginningOfAKey)),
  );
  await forgetWhatWasAsked();
  await tellThePages({ kind: "another-server" });
}
