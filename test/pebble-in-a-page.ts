import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

import type { Extension, Page } from "puppeteer-core";

const triesOfAnAssertion = 100;
const pauseBetweenTries = 50;

export async function eventually(
  assertion: () => Promise<void>,
  mostTries = triesOfAnAssertion,
) {
  for (let tries = 1; tries < mostTries; tries += 1) {
    try {
      await assertion();
      return;
    } catch {
      await pause(pauseBetweenTries);
    }
  }
  await assertion();
}

export async function untilDrawn(page: Page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      }),
  );
}

async function partOfPebble(page: Page) {
  return (
    (await page.$(
      '::-p-aria([role="dialog"][name="이 부분을 어떻게 바꿀까요?"])',
    )) ?? (await page.$('::-p-aria([role="status"])'))
  );
}

export async function tooltipIn(page: Page) {
  const part = await partOfPebble(page);
  const tooltip = await part?.evaluateHandle((element) => {
    const root = element.getRootNode();
    return root instanceof ShadowRoot ? root.querySelector(".tooltip") : null;
  });
  const element = tooltip?.asElement();
  assert.ok(element, "pebble is not in the page");
  return element.toElement("div");
}

export async function shownIn(page: Page) {
  await untilDrawn(page);
  const part = await partOfPebble(page);
  return part?.evaluate((element) => {
    const root = element.getRootNode();
    if (!(root instanceof ShadowRoot))
      throw new Error("pebble stands outside of a shadow root");
    const boxOf = (selector: string) => {
      const shown = root.querySelector(selector);
      if (shown === null || !shown.checkVisibility()) return null;
      const { x, y, width, height } = shown.getBoundingClientRect();
      return { x, y, width, height };
    };
    const textOf = (selector: string) =>
      boxOf(selector) === null
        ? ""
        : (root.querySelector(selector)?.textContent ?? "");
    return {
      said: textOf(".hint > p"),
      text: textOf(".text"),
      boxOfTheText: boxOf(".text"),
      elementsOfTheText: root.querySelectorAll(".text *").length,
      scrolledInTheText: root.querySelector(".text")?.scrollTop,
      act: textOf("button"),
      isWaiting: boxOf("progress") !== null,
      pointed: boxOf(".pointed"),
      picked: boxOf(".picked"),
      hint: boxOf(".hint"),
      buttonOfTheHint: boxOf(".hint button"),
      tooltip: boxOf(".tooltip"),
      field: boxOf("textarea"),
      button: boxOf("button"),
      words: root.querySelector("textarea")?.value,
      sentence: root.querySelector("p")?.textContent,
      focused: root.activeElement?.localName,
    };
  });
}

export async function styleIn(page: Page, selector: string) {
  const part = await partOfPebble(page);
  assert.ok(part, "pebble is not in the page");
  return part.evaluate((element, wanted) => {
    const root = element.getRootNode();
    const found =
      root instanceof ShadowRoot ? root.querySelector(wanted) : null;
    if (found === null) throw new Error(`pebble holds no ${wanted}`);
    const style = getComputedStyle(found);
    return Object.fromEntries(
      Array.from(style, (name) => [name, style.getPropertyValue(name)]),
    );
  }, selector);
}

export async function buttonOfPebble(page: Page, name: string) {
  const button = await page.waitForSelector(
    `::-p-aria([role="button"][name="${name}"])`,
    { visible: true, timeout: 5_000 },
  );
  assert.ok(button, `pebble has no button ${name}`);
  return button;
}

export async function pressInPebble(page: Page, name: string, count = 1) {
  await page.bringToFront();
  await (await buttonOfPebble(page, name)).click({ count });
  await untilDrawn(page);
}

export function holdsPebble(page: Page) {
  return page.evaluate(
    () => document.querySelector('[popover="manual"]:not([id])') !== null,
  );
}

export async function workerOf(extension: Extension) {
  const [worker] = await extension.workers();
  assert.ok(worker, "the service worker does not run");
  return worker;
}

export async function actionIn(page: Page, extension: Extension) {
  await page.bringToFront();
  const worker = await workerOf(extension);
  return worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    const tabId = tab?.id;
    if (tabId === undefined) throw new Error("no tab is active");
    return {
      tabId,
      mark: await chrome.action.getBadgeText({ tabId }),
      title: await chrome.action.getTitle({ tabId }),
    };
  });
}

const pressesUntilChromeTakesOne = 5;

export async function pressTheActionIn(page: Page, extension: Extension) {
  await page.bringToFront();
  const before = await holdsPebble(page);
  const worker = await workerOf(extension);
  for (let count = 0; count < pressesUntilChromeTakesOne; count += 1) {
    await extension.triggerAction(page);
    await eventually(async () => {
      const isAnswered =
        (await holdsPebble(page)) !== before ||
        (await actionIn(page, extension)).mark === "!";
      assert.ok(isAnswered, "the press of the action was not answered");
    });
    if ((await holdsPebble(page)) !== before) break;
    const { tabId } = await actionIn(page, extension);
    await worker.evaluate(
      (id) => chrome.action.setBadgeText({ tabId: id, text: "" }),
      tabId,
    );
  }
  assert.equal(await holdsPebble(page), !before);
  await untilDrawn(page);
}

export function boxIn(page: Page, selector: string) {
  return page.$eval(selector, (element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  });
}

export function middleOf(box: Awaited<ReturnType<typeof boxIn>>) {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export async function pointAt(page: Page, selector: string) {
  const { x, y } = middleOf(await boxIn(page, selector));
  await page.mouse.move(x, y);
  await untilDrawn(page);
}

export async function click(page: Page, selector: string) {
  await pointAt(page, selector);
  await page.mouse.down();
  await page.mouse.up();
  await untilDrawn(page);
}

export async function pressTheButton(page: Page, count = 1) {
  const shown = await shownIn(page);
  assert.ok(shown?.button, "no button is shown");
  const { x, y } = middleOf(shown.button);
  await page.mouse.click(x, y, { count });
}

export async function pressSend(page: Page) {
  await pressTheButton(page);
  await untilDrawn(page);
}

export async function assertPicked(page: Page, selector: string) {
  const shown = await shownIn(page);
  assert.ok(shown?.tooltip, "no tooltip is shown");
  assert.deepEqual(shown.picked, await boxIn(page, selector));
}

export async function composeALetter(page: Page) {
  const session = await page.createCDPSession();
  await session.send("Input.imeSetComposition", {
    text: "하",
    selectionStart: 1,
    selectionEnd: 1,
  });
  await session.detach();
}

export function pageOf(body: string, style = "", script = "") {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>page</title><style>body { margin: 0; font: 16px/1.5 sans-serif } ${style}</style></head><body>${body}<script>${script}</script></body></html>` as const;
}

export function listeningTo(kinds: string, target: string) {
  return `var heard = []; for (const kind of "${kinds}".split(" ")) ${target}.addEventListener(kind, (event) => heard.push(event.type));` as const;
}

export function heardIn(page: Page) {
  return page.evaluate("heard");
}
