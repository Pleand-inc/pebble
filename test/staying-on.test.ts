import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import {
  startABrowserWithPebble,
  whole,
} from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  black,
  change,
  connectTo,
  draft,
  letChromeGiveTheAccessTo,
  openTheShop,
  openWithADraft,
  openWithTheAccess,
  pathOfTheShop,
  red,
  redPart,
  text,
  turnOnWithTheDraft,
  usualPage,
} from "pebble/test/draft-of-a-server";
import { connect, disconnect } from "pebble/test/options-of-pebble";
import {
  holdsPebble,
  pressInPebble,
  pressTheActionIn,
  workerOf,
} from "pebble/test/pebble-in-a-page";
import { twoParts } from "pebble/test/sending-in-a-page";
import {
  looksOf,
  toolsIn,
  toolsOfADraft,
  untilItIs,
  untilItLooks,
  untilThePageShows,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";
import { z } from "zod";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

beforeEach(() => running.closeThePagesOfTheShops());

after(() => running.close());

const question = "허용하면 새로고침해도 바꾼 화면이 보여요";
const asking = { hint: question, acts: ["허용", "닫기"] };
const pointing = { hint: "바꿀 곳을 눌러 주세요", acts: [] };

async function noteWhatChromeIsAskedFor({ isRefused }: { isRefused: boolean }) {
  const worker = await workerOf(running.extension);
  await worker.evaluate((refuses) => {
    const asked = new Array<string>();
    const request = chrome.permissions.request.bind(chrome.permissions);
    chrome.permissions.request = (wanted) => {
      asked.push(...(wanted.origins ?? []));
      return refuses ? Promise.resolve(false) : request(wanted);
    };
    Object.assign(globalThis, {
      endTheNote: () => {
        chrome.permissions.request = request;
        return asked;
      },
    });
  }, isRefused);
  return async () => worker.evaluate("endTheNote()");
}

async function turnOffAndOn(
  page: Page,
  server: Parameters<typeof turnOnWithTheDraft>[2],
) {
  await page.bringToFront();
  await pressTheActionIn(page, running.extension);
  await turnOnWithTheDraft(running, page, server);
  await pause(300);
}

async function accessOfPebble() {
  const worker = await workerOf(running.extension);
  return worker.evaluate(
    async () => (await chrome.permissions.getAll()).origins,
  );
}

test("turning-on: The access is given", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { server, page } = shop;
  await letChromeGiveTheAccessTo(running, running.shop);
  await untilThePageShows(page, asking);
  const endTheNote = await noteWhatChromeIsAskedFor({ isRefused: false });
  await pressInPebble(page, "허용");
  await untilThePageShows(page, pointing);
  await untilItIs(
    async () =>
      (await accessOfPebble())?.includes(`${running.shop}/*`) === true,
    "pebble has no access to the page",
  );
  assert.deepEqual(await endTheNote(), [`${running.shop}/*`]);
  await turnOffAndOn(page, server);
  assert.partialDeepStrictEqual(await toolsIn(page), pointing);
});

test("turning-on: The access is refused", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { server, page } = shop;
  const endTheNote = await noteWhatChromeIsAskedFor({ isRefused: true });
  await untilThePageShows(page, asking);
  await pressInPebble(page, "허용");
  await untilThePageShows(page, pointing);
  assert.deepEqual(await endTheNote(), [`${running.shop}/*`]);
  await untilItLooks(page, "#part", { color: red });

  const other = await running.browser.newPage();
  await other.goto(`${running.anotherShop}${pathOfTheShop}`);
  await turnOnWithTheDraft(running, other, server);
  await untilThePageShows(other, asking);
  await pressInPebble(other, "닫기");
  for (const each of [page, other]) {
    await turnOffAndOn(each, server);
    assert.partialDeepStrictEqual(await toolsIn(each), pointing);
    await untilItLooks(each, "#part", { color: red });
  }
  assert.deepEqual(await accessOfPebble(), [`${server.address}/*`]);
});

test("turning-on: The question after the address was cleared", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  await untilThePageShows(page, asking);
  await pressInPebble(page, "닫기");
  await untilThePageShows(page, pointing);
  await disconnect(running);
  await connect(running, server.address);
  await turnOffAndOn(page, server);
  await untilThePageShows(page, asking);
});

test("turning-on: A server without a draft asks for nothing", async () => {
  using server = await connectTo(running, draft());
  server.answersAboutTheDraft();
  const page = await openTheShop(running);
  await turnOnWithTheDraft(running, page, server);
  await pause(500);
  assert.partialDeepStrictEqual(await toolsIn(page), pointing);
});

test("turning-on: A load and another page of the address", async () => {
  using shop = await openWithTheAccess(running, draft([change([redPart])]));
  const { page } = shop;
  const assertDrawn = async () => {
    await untilItLooks(page, "#part", { color: red });
    await untilThePageShows(page, { tools: [...toolsOfADraft, "반영 1"] });
  };
  await page.reload();
  await assertDrawn();
  await page.goto(running.addressOf(twoParts));
  await assertDrawn();
  const other = await openTheShop(running);
  await pause(500);
  assert.equal(await holdsPebble(other), false);
  assert.equal(await looksOf(other, "#part", "color"), black);
});

test("turning-on: Off stays off", async () => {
  using shop = await openWithTheAccess(running, draft([change([redPart])]));
  const { page } = shop;
  await pressTheActionIn(page, running.extension);
  await page.reload();
  await pause(1_500);
  assert.equal(await holdsPebble(page), false);
  assert.equal(await looksOf(page, "#part", "color"), black);
});

test("turning-on: Another address and back", async () => {
  using shop = await openWithTheAccess(running, draft([change([redPart])]));
  const { page } = shop;
  await page.goto(`${running.anotherShop}${pathOfTheShop}`);
  await pause(500);
  assert.equal(await holdsPebble(page), false);
  assert.equal(await looksOf(page, "#part", "color"), black);
  await page.goto(`${running.shop}${pathOfTheShop}`);
  await untilItLooks(page, "#part", { color: red });
  assert.equal(await holdsPebble(page), true);
});

const noteEachPicture = `
  var pictures = [];
  (function watch() {
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        const isHidden = getComputedStyle(document.documentElement).opacity === "0";
        pictures.push({
          isInTheFirstSecond: performance.now() < 1000,
          isHidden,
          parts: Array.from(document.querySelectorAll("p"), (part) => getComputedStyle(part).color + " " + part.textContent),
        });
      };
      channel.port2.postMessage("");
      watch();
    });
  })();`;

const notedPictures = z.array(
  z.object({
    isInTheFirstSecond: z.boolean(),
    isHidden: z.boolean(),
    parts: z.array(z.string()),
  }),
);

async function picturesOf(page: Page) {
  return notedPictures.parse(await page.evaluate("pictures"));
}

const startOfAWatchedPage = `<!doctype html><html><head><meta charset="utf-8"><title>page</title><script>${noteEachPicture}</script></head><body><p id="part">part</p>`;
const endOfAWatchedPage = '<p id="other">other</p></body></html>';

test("turning-on: The first picture after a load", async () => {
  const kept = draft([change([redPart, text("#other", "other", "new")])]);
  using shop = await openWithTheAccess(running, kept);
  const { page } = shop;
  running.putAt(pathOfTheShop, (response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.write(startOfAWatchedPage);
    setTimeout(() => response.end(endOfAWatchedPage), 500);
  });
  await page.reload();
  await untilItLooks(page, "#part", { color: red });
  await pause(500);
  const seen = (await picturesOf(page))
    .filter(({ isHidden }) => !isHidden)
    .flatMap(({ parts }) => parts);
  assert.deepEqual(new Set(seen), new Set([`${red} part`, `${black} new`]));
});

async function silenceTheWorker() {
  const worker = await workerOf(running.extension);
  await worker.evaluate(() => {
    const { session } = chrome.storage;
    const usual = { get: session.get.bind(session) };
    Object.assign(session, { get: () => new Promise(() => undefined) });
    Object.assign(globalThis, {
      letItAnswer: () => {
        Object.assign(session, usual);
      },
    });
  });
  return async () => {
    await worker.evaluate("letItAnswer()");
  };
}

const watchedPage = whole(`${startOfAWatchedPage}${endOfAWatchedPage}`);

test("turning-on: A worker that does not answer", async () => {
  using shop = await openWithTheAccess(running, draft([change([redPart])]));
  const { page } = shop;
  running.putAt(pathOfTheShop, watchedPage);
  const letItAnswer = await silenceTheWorker();
  await page.reload();
  await pause(1_500);
  const pictures = await picturesOf(page);
  await letItAnswer();
  assert.equal(pictures[0]?.isHidden, true);
  const [firstShown] = pictures.filter(({ isHidden }) => !isHidden);
  assert.equal(firstShown?.isInTheFirstSecond, true);
});

test("turning-on: A tab with pebble off while the worker does not answer", async () => {
  using _ = await openWithTheAccess(
    running,
    draft([change([redPart])]),
    usualPage,
  );
  running.putAt(pathOfTheShop, watchedPage);
  const letItAnswer = await silenceTheWorker();
  const other = await running.browser.newPage();
  await other.goto(`${running.shop}${pathOfTheShop}`);
  await pause(1_000);
  const pictures = await picturesOf(other);
  await letItAnswer();
  assert.ok(pictures.length > 0);
  assert.deepEqual(
    pictures.filter(({ isHidden, parts }) => isHidden || parts.length === 0),
    [],
  );
});
