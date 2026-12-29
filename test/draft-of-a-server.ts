import { randomUUID } from "node:crypto";

import { share } from "pebble/src/numbers";
import type { Share } from "pebble/src/numbers";
import { inTheSettingsOfChrome, whole } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { connect, openTheOptions } from "pebble/test/options-of-pebble";
import {
  pageOf,
  pressTheActionIn,
  untilDrawn,
} from "pebble/test/pebble-in-a-page";
import { answering, startAServer } from "pebble/test/server-for-pebble";
import type { ServerForPebble } from "pebble/test/server-for-pebble";
import { untilItIs } from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";
import { z } from "zod";

type Fields = Record<string, unknown>;

export const wordsWithADraft = z.object({
  id: z.string(),
  conversation: z.string(),
  page: z.string(),
  words: z.string(),
  part: z.optional(z.looseObject({ text: z.string() })),
  place: z.optional(
    z.object({
      selector: z.string(),
      at: z.object({
        x: z.custom<Share>(share.is),
        y: z.custom<Share>(share.is),
      }),
    }),
  ),
  seen: z.optional(z.looseObject({})),
});

export function wordsSentTo({ received }: ServerForPebble) {
  return received.flatMap(({ path, body }) =>
    path === "/pebble/v1/requests" ? [wordsWithADraft.parse(body)] : [],
  );
}

export const pathOfTheShop = "/shop";

const pageOfTheShop = "http://localhost/shop";

export function look(selector: string, looks: Fields, more: Fields = {}) {
  return { target: "look", selector, looks, reach: "everywhere", ...more };
}

export function text(selector: string, from: string, to: string) {
  return { target: "text", selector, from, to, reach: "everywhere" };
}

export function image(selector: string, from: string, to: string) {
  return { target: "image", selector, from, to, reach: "everywhere" };
}

export function move(selector: string, into: string, before?: string) {
  return { target: "move", selector, into, before, reach: "everywhere" };
}

export function remove(selector: string) {
  return { target: "remove", selector, reach: "everywhere" };
}

export function change(states: unknown[], more: Fields = {}) {
  return {
    id: randomUUID(),
    words: "words of a change",
    page: pageOfTheShop,
    states,
    ...more,
  };
}

export function turn(words: string, more: Fields = {}) {
  return { id: randomUUID(), words, state: "changed", ...more };
}

const middle = { x: 0.5, y: 0.5 };

export function placeAt(selector: string, at = middle) {
  return { selector, at };
}

export function talk(more: Fields = {}) {
  return {
    conversation: randomUUID(),
    page: pageOfTheShop,
    name: "문단",
    place: placeAt("#part"),
    settled: false,
    turns: [turn("words")],
    ...more,
  };
}

export function draft(changes: object[] = [], more: Fields = {}) {
  return { revision: 1, changes, talks: [], ...more };
}

export type DraftOfAServer = ReturnType<typeof draft>;

export function keeping(kept: DraftOfAServer) {
  return answering({ kind: "kept", kept });
}

export function changing(kept: unknown, more: Fields = {}) {
  return answering({ kind: "changed", kept, ...more });
}

export const red = "rgb(200, 0, 0)";
export const black = "rgb(0, 0, 0)";

export const redPart = look("#part", { color: red });

export const usualPage = pageOf(
  '<p id="part">part</p><p id="other">other</p>',
  "p { margin: 0; height: 40px }",
);

function entryOf(number: string, name: string) {
  return `<li id="anchorBoxId_${number}"><div class="thumbnail"><img id="eListPrdImage${number}_1" alt="${name}" src="/${number}.jpg"></div><div class="description"><strong class="name"><a href="/product/x/${number}/"><span class="title displaynone">상품명 :</span> <span>${name}</span></a></strong><ul class="spec"><li rel="소비자가"><strong class="title">소비자가 :</strong> <span>15,000원</span></li><li rel="판매가"><strong class="title">판매가 :</strong> <span>10,000원</span></li><li rel="상품요약정보"><strong class="title">상품요약정보 :</strong> <span>손으로 만들어요</span></li></ul></div></li>` as const;
}

export function listOfProducts(id: string) {
  return `<ul id="${id}" class="prdList">${entryOf("12", "컵")}${entryOf("13", "접시")}</ul>` as const;
}

export async function connectTo(
  running: BrowserWithPebble,
  kept: DraftOfAServer,
) {
  const server = await startAServer();
  server.answersAboutTheDraft(keeping(kept));
  await connect(running, server.address);
  return server;
}

export async function untilTheDraftWasAskedFor(
  page: Page,
  { receivedAboutTheDraft }: ServerForPebble,
  count = 1,
) {
  await untilItIs(
    () => receivedAboutTheDraft[count - 1]?.answeredAt !== undefined,
    `the draft was not asked for ${count} times`,
  );
  await untilDrawn(page);
}

export async function turnOnWithTheDraft(
  { extension }: BrowserWithPebble,
  page: Page,
  server: ServerForPebble,
) {
  const count = server.receivedAboutTheDraft.length;
  await pressTheActionIn(page, extension);
  await untilTheDraftWasAskedFor(page, server, count + 1);
}

export async function openTheShop(
  running: BrowserWithPebble,
  html: string = usualPage,
  query = "",
) {
  const page = await running.browser.newPage();
  await page.goto(`${running.putAt(pathOfTheShop, whole(html))}${query}`);
  return page;
}

async function openWith(
  running: BrowserWithPebble,
  server: ServerForPebble,
  html: string,
) {
  const page = await openTheShop(running, html);
  await turnOnWithTheDraft(running, page, server);
  return { server, page, [Symbol.dispose]: () => server.close() };
}

export async function openWithADraft(
  running: BrowserWithPebble,
  kept: DraftOfAServer,
  html: string = usualPage,
) {
  return openWith(running, await connectTo(running, kept), html);
}

export function letChromeGiveTheAccessTo(
  { browser, extension }: BrowserWithPebble,
  address: string,
) {
  return inTheSettingsOfChrome(browser, [
    `chrome.developerPrivate.addHostPermission("${extension.id}", "${new URL(address).origin}/*")`,
  ]);
}

export async function giveTheAccessTo(
  running: BrowserWithPebble,
  address: string,
) {
  await letChromeGiveTheAccessTo(running, address);
  const page = await openTheOptions(running);
  const isGiven = await page.evaluate(
    (origin) => chrome.permissions.request({ origins: [`${origin}/*`] }),
    new URL(address).origin,
  );
  await page.close();
  if (!isGiven) throw new Error(`Chrome gave no access to ${address}`);
}

export async function openWithTheAccess(
  running: BrowserWithPebble,
  kept: DraftOfAServer,
  html: string = usualPage,
) {
  const server = await connectTo(running, kept);
  await giveTheAccessTo(running, running.shop);
  return openWith(running, server, html);
}
