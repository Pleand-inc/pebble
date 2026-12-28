import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

import { inTheSettingsOfChrome } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  assertPicked,
  click,
  eventually,
  middleOf,
  pageOf,
  pressTheActionIn,
  pressTheButton,
  shownIn,
  workerOf,
} from "pebble/test/pebble-in-a-page";
import type { ServerForPebble } from "pebble/test/server-for-pebble";
import type { Page } from "puppeteer-core";

const triesUntilAnAnswer = 500;
const longerThanAPauseBetweenQuestions = 4_000;

export const twoParts = pageOf('<p id="part">part</p><p id="other">other</p>');

export async function toldIn(page: Page) {
  const shown = await shownIn(page);
  assert.ok(shown?.tooltip, "no tooltip is shown");
  const { sentence, text, words, act, isWaiting } = shown;
  return { sentence, text, words, act, isWaiting };
}

type Told = Awaited<ReturnType<typeof toldIn>>;

export async function untilTold(page: Page, expected: Partial<Told>) {
  await page.bringToFront();
  await eventually(async () => {
    assert.partialDeepStrictEqual(await toldIn(page), expected);
  }, triesUntilAnAnswer);
}

export async function untilTheHintSays(page: Page, said: string) {
  await page.bringToFront();
  await eventually(async () => {
    assert.equal((await shownIn(page))?.said, said);
  }, triesUntilAnAnswer);
}

export async function turnOnAndPick(
  { extension }: BrowserWithPebble,
  page: Page,
  selector = "#part",
) {
  await pressTheActionIn(page, extension);
  await click(page, selector);
  await assertPicked(page, selector);
}

export async function writeInTheField(page: Page, words: string) {
  const shown = await shownIn(page);
  assert.ok(shown?.field, "no field is shown");
  const { x, y } = middleOf(shown.field);
  await page.mouse.click(x, y);
  await page.keyboard.type(words);
}

export async function openAndSend(
  running: BrowserWithPebble,
  words = "words",
  html: string = twoParts,
) {
  const page = await running.open(html);
  await turnOnAndPick(running, page);
  await page.keyboard.type(words);
  await pressTheButton(page);
  return page;
}

export async function untilReceived(
  server: ServerForPebble,
  count: ServerForPebble["received"]["length"],
) {
  await eventually(async () => {
    assert.equal(server.received.length, count);
  }, triesUntilAnAnswer);
}

export async function assertNothingArrives(...servers: ServerForPebble[]) {
  await pause(500);
  const before = servers.map(({ received }) => received.length);
  await pause(longerThanAPauseBetweenQuestions);
  assert.deepEqual(
    servers.map(({ received }) => received.length),
    before,
  );
}

export async function tabsWith(
  { browser }: Pick<BrowserWithPebble, "browser">,
  end: string,
) {
  const pages = await browser.pages();
  return pages.filter((page) => page.url().endsWith(end));
}

export async function untilATabWith(running: BrowserWithPebble, end: string) {
  const target = await running.browser.waitForTarget((each) =>
    each.url().endsWith(end),
  );
  const page = await target.page();
  assert.ok(page, `no tab with ${end}`);
  return page;
}

export async function signInInTheNewTab(running: BrowserWithPebble) {
  const tab = await untilATabWith(running, "/login");
  await tab.waitForSelector("button");
  await Promise.all([tab.waitForNavigation(), tab.click("button")]);
  return tab;
}

export async function placeOfTheTabInFront({ extension }: BrowserWithPebble) {
  const worker = await workerOf(extension);
  return worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true });
    if (tab === undefined) throw new Error("no tab is active");
    return tab.index;
  });
}

export function takeTheAccessBack(
  { browser, extension }: BrowserWithPebble,
  { address }: ServerForPebble,
) {
  return inTheSettingsOfChrome(browser, [
    `chrome.developerPrivate.removeHostPermission("${extension.id}", "${address}/*")`,
  ]);
}
