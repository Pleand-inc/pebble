import assert from "node:assert/strict";

import {
  eventually,
  middleOf,
  pressInPebble,
  untilDrawn,
} from "pebble/test/pebble-in-a-page";
import type { Page } from "puppeteer-core";

const triesUntilAnAnswer = 500;

export const usualTools = ["의견 남기기", "화면 전체에 말하기"];

export const toolsOfADraft = [...usualTools, "처음 화면 보기", "되돌리기"];

export async function rootOfPebble(page: Page) {
  const bar = await page.waitForSelector(
    '::-p-aria([role="toolbar"][name="화면 도구"])',
    { timeout: 5_000 },
  );
  assert.ok(bar, "pebble shows no bar");
  return bar;
}

export async function toolsIn(page: Page) {
  await page.bringToFront();
  await untilDrawn(page);
  const bar = await rootOfPebble(page);
  return bar.evaluate((element) => {
    const root = element.getRootNode();
    if (!(root instanceof ShadowRoot))
      throw new Error("pebble stands outside of a shadow root");
    const all = (selector: string) =>
      Array.from(root.querySelectorAll(selector)).filter((each) =>
        each.checkVisibility(),
      );
    const textsAt = (selector: string) =>
      all(selector).map((each) => each.textContent ?? "");
    const boxesAt = (selector: string) =>
      all(selector).map((each) => {
        const { x, y, width, height } = each.getBoundingClientRect();
        return { x, y, width, height };
      });
    const boxesOfThePins = boxesAt(".pins > button");
    const buttons = all(".bar > button");
    return {
      tools: buttons.map((each) => each.ariaLabel ?? ""),
      on: buttons
        .filter((each) => each.ariaPressed === "true")
        .map((each) => each.ariaLabel),
      names: textsAt(".name"),
      bar: boxesAt(".bar")[0],
      hint: textsAt(".hint > p").join(""),
      acts: textsAt(".hint button"),
      boxOfTheHint: boxesAt(".hint")[0],
      list:
        all(".list").length === 0
          ? undefined
          : {
              title: textsAt(".title").join(""),
              changes: all(".change").map((each) =>
                Array.from(each.children, (child) => child.textContent),
              ),
              leftOut: textsAt(".left-out").join(""),
              whyNoOffer: textsAt(".why-no-offer").join(""),
              steps: all(".step").map((each) =>
                Array.from(each.children, (child) => child.textContent),
              ),
              text: textsAt(".text-of-the-work").join(""),
              press: textsAt(".how-the-press-stands").join(""),
              acts: textsAt(".list > form > button"),
              offers: textsAt(".list .what-it-does"),
              labels: textsAt(".list .press > button"),
              refusedPress: textsAt(".list .refused-press").join(""),
            },
      boxOfTheList: boxesAt(".list")[0],
      pins: all(".pins > button").map((each, index) => ({
        name: each.ariaLabel,
        state: each.className,
        box: boxesOfThePins[index] ?? { x: 0, y: 0, width: 0, height: 0 },
      })),
      turns: all(".turns > div").map((each) =>
        Array.from(each.children, (child) => child.textContent),
      ),
      settling: textsAt(".settling > button"),
      isPointed: all(".pointed").length > 0,
      focused: root.activeElement?.ariaLabel ?? root.activeElement?.localName,
    };
  });
}

type InThePage = Awaited<ReturnType<typeof toolsIn>>;

export async function untilThePageShows(
  page: Page,
  expected: Partial<Record<keyof InThePage, unknown>>,
) {
  await eventually(async () => {
    assert.partialDeepStrictEqual(await toolsIn(page), expected);
  }, triesUntilAnAnswer);
}

export async function untilTheListShows(
  page: Page,
  expected: Partial<Record<keyof NonNullable<InThePage["list"]>, unknown>>,
) {
  await eventually(async () => {
    assert.partialDeepStrictEqual((await toolsIn(page)).list, expected);
  }, triesUntilAnAnswer);
}

export async function untilThePinsAre(page: Page, names: string[]) {
  await eventually(async () => {
    const { pins } = await toolsIn(page);
    assert.deepEqual(
      pins.map(({ name }) => name),
      names,
    );
  }, triesUntilAnAnswer);
}

export async function openTheList(page: Page) {
  const name = (await toolsIn(page)).tools.find((each) =>
    each.startsWith("반영"),
  );
  assert.ok(name, "the bar holds no 반영");
  await pressInPebble(page, name);
}

export async function pressThePin(page: Page, name: string) {
  await untilTheseArePins(page, name);
  await pressInPebble(page, name);
}

async function untilTheseArePins(page: Page, name: string) {
  await eventually(async () => {
    const { pins } = await toolsIn(page);
    assert.ok(
      pins.some((each) => each.name === name),
      `no pin ${name}`,
    );
  }, triesUntilAnAnswer);
}

export async function shownInPebble(page: Page, selector: string) {
  const bar = await rootOfPebble(page);
  const found = await bar.evaluateHandle((element, wanted) => {
    const root = element.getRootNode();
    if (!(root instanceof ShadowRoot)) return null;
    return (
      Array.from(root.querySelectorAll(wanted)).find((each) =>
        each.checkVisibility(),
      ) ?? null
    );
  }, selector);
  const shown = found.asElement();
  assert.ok(shown, `pebble shows no ${selector}`);
  return shown;
}

export async function pressTheOfferOfTheList(page: Page, count = 1) {
  const button = await shownInPebble(page, ".list .press > button");
  const box = await button.boundingBox();
  assert.ok(box, "the list shows no offer");
  const { x, y } = middleOf(box);
  await page.mouse.click(x, y, { count });
}

export function looksOf(page: Page, selector: string, property: string) {
  return page.$eval(
    selector,
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  );
}

export async function untilItLooks(
  page: Page,
  selector: string,
  looks: Record<string, string>,
) {
  await eventually(async () => {
    for (const [property, value] of Object.entries(looks))
      assert.equal(await looksOf(page, selector, property), value);
  }, triesUntilAnAnswer);
}

export async function untilItReads(
  page: Page,
  selector: string,
  written: string,
) {
  await eventually(async () => {
    assert.equal(
      await page.$eval(selector, ({ textContent }) => textContent),
      written,
    );
  }, triesUntilAnAnswer);
}

export async function untilItIs(
  isSo: () => boolean | Promise<boolean>,
  what: string,
) {
  await eventually(async () => {
    assert.ok(await isSo(), what);
  }, triesUntilAnAnswer);
}
