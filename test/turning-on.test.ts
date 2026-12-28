import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  boxIn,
  click,
  eventually,
  holdsPebble,
  pageOf,
  pointAt,
  pressTheActionIn,
  shownIn,
} from "pebble/test/pebble-in-a-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const pageWithAPart = pageOf('<p id="part">part</p>');

async function outlinedIn(page: Page) {
  await page.bringToFront();
  await page.mouse.move(500, 700);
  await pointAt(page, "#part");
  return (await shownIn(page))?.pointed;
}

async function actionIn(page: Page) {
  await page.bringToFront();
  const [worker] = await running.extension.workers();
  assert.ok(worker, "the service worker does not run");
  return worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    const tabId = tab?.id;
    if (tabId === undefined) throw new Error("no tab is active");
    return {
      mark: await chrome.action.getBadgeText({ tabId }),
      title: await chrome.action.getTitle({ tabId }),
    };
  });
}

const refused = { mark: "!", title: "이 페이지에서는 켤 수 없어요" };
const usual = { mark: "", title: "pebble" };

async function pressOnAPageOfTheBrowser() {
  const page = await running.browser.newPage();
  await page.goto("chrome://version");
  await running.extension.triggerAction(page);
  await eventually(async () => {
    assert.deepEqual(await actionIn(page), refused);
  });
  return page;
}

test("turning-on: A press on a page", async () => {
  const other = await running.open(pageWithAPart);
  const page = await running.open(pageWithAPart);
  await pressTheActionIn(page, running.extension);
  assert.deepEqual(await outlinedIn(page), await boxIn(page, "#part"));
  assert.equal(await outlinedIn(other), undefined);
});

test("turning-on: A second press", async () => {
  const other = await running.open(pageWithAPart);
  const page = await running.open(pageWithAPart);
  await pressTheActionIn(other, running.extension);
  await pressTheActionIn(page, running.extension);
  await pressTheActionIn(page, running.extension);
  assert.equal(await outlinedIn(page), undefined);
  assert.deepEqual(await outlinedIn(other), await boxIn(other, "#part"));
});

test("turning-on: Turned off while a tooltip stands", async () => {
  const page = await running.open(
    pageOf(
      '<input id="field"><div style="height: 2000px"></div><p id="part">part</p><button id="button" type="button">button</button><div style="height: 2000px"></div>',
      "",
      "var presses = 0; button.addEventListener('click', () => { presses += 1; });",
    ),
  );
  const htmlOf = () => page.evaluate(() => document.documentElement.outerHTML);
  const scrolled = () => page.evaluate(() => scrollY);
  await page.focus("#field");
  await page.evaluate(() => scrollTo(0, 1800));
  const [html, scroll] = [await htmlOf(), await scrolled()];

  await pressTheActionIn(page, running.extension);
  await click(page, "#part");
  await page.keyboard.type("words");
  assert.equal((await shownIn(page))?.words, "words");
  await pressTheActionIn(page, running.extension);

  assert.equal(await htmlOf(), html);
  assert.equal(await scrolled(), scroll);
  await page.keyboard.type("a");
  assert.equal(await page.$eval("input", ({ value }) => value), "a");
  await page.evaluate(() => scrollTo(0, 1800));
  await click(page, "#button");
  assert.equal(await page.evaluate("presses"), 1);
});

test("turning-on: The page is loaded again", async () => {
  const first = await running.open(pageWithAPart);
  const second = await running.open(pageWithAPart);
  await pressTheActionIn(first, running.extension);
  await pressTheActionIn(second, running.extension);
  await first.bringToFront();
  await first.reload();
  await second.bringToFront();
  await second.goto(running.addressOf(pageWithAPart));
  for (const page of [first, second]) {
    assert.equal(await outlinedIn(page), undefined);
    assert.equal(await holdsPebble(page), false);
    await pressTheActionIn(page, running.extension);
    assert.deepEqual(await outlinedIn(page), await boxIn(page, "#part"));
  }
});

test("turning-on: A page of the browser itself", async () => {
  const refusedPage = await pressOnAPageOfTheBrowser();
  const page = await running.open(pageWithAPart);
  await pressTheActionIn(page, running.extension);
  assert.deepEqual(await actionIn(page), usual);
  assert.deepEqual(await actionIn(refusedPage), refused);
});

test("turning-on: Another page after a refused one", async () => {
  const page = await pressOnAPageOfTheBrowser();
  const other = await running.open(pageWithAPart);
  assert.deepEqual(await actionIn(other), usual);
  assert.deepEqual(await actionIn(page), refused);
  await page.goto(running.addressOf(pageWithAPart));
  assert.deepEqual(await actionIn(page), usual);
});
