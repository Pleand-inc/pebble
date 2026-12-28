import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

import { eventually, middleOf, tooltipIn } from "pebble/test/pebble-in-a-page";
import type { ElementHandle, Page } from "puppeteer-core";

const triesUntilAnAnswer = 500;
const longerThanTheRest = 1_000;

export interface Place {
  page: Page;
  holder: () => Promise<ElementHandle>;
}

export function inTheTooltip(page: Page) {
  return { page, holder: () => tooltipIn(page) } satisfies Place;
}

export function inTheChat(chat: Page, position = -1) {
  return {
    page: chat,
    async holder() {
      const request = (await chat.$$(".request")).at(position);
      assert.ok(request, "the chat shows no request there");
      return request;
    },
  } satisfies Place;
}

export async function shownAt({ holder }: Place) {
  return (await holder()).evaluate((element) => {
    const shown = (selector: string) =>
      Array.from(element.querySelectorAll(selector)).filter((each) =>
        each.checkVisibility(),
      );
    const textAt = (selector: string) =>
      shown(selector)
        .map(({ textContent }) => textContent)
        .join(", ");
    return {
      asked: textAt(".words"),
      sentence: textAt(".sending > p, .answer > p"),
      text: textAt(".text"),
      acts: textAt(".sending > button, .buttons > button"),
      host: textAt(".host"),
      seeing: textAt(".place > button"),
      refusedAddress: textAt(".refused-address"),
      refusedOffer: textAt(".refused-offer"),
      heading: textAt(".whose"),
      does: textAt(".what-it-does"),
      label: textAt(".press > button"),
      pressed: textAt(".pressed"),
      refusedPress: textAt(".refused-press"),
    };
  });
}

type ShownAtAPlace = Awaited<ReturnType<typeof shownAt>>;

export async function untilShown(
  place: Place,
  expected: Partial<ShownAtAPlace>,
) {
  await place.page.bringToFront();
  await eventually(async () => {
    assert.partialDeepStrictEqual(await shownAt(place), expected);
  }, triesUntilAnAnswer);
}

export async function elementAt({ holder }: Place, selector: string) {
  const element = await (await holder()).$(selector);
  assert.ok(element, `nothing stands at ${selector}`);
  return element;
}

export async function boxAt(place: Place, selector: string) {
  const box = await (await elementAt(place, selector)).boundingBox();
  assert.ok(box, `${selector} is not shown`);
  return box;
}

export const buttonOfTheOffer = ".press > button";

export async function pressAtOnce(place: Place, count = 1) {
  const { x, y } = middleOf(await boxAt(place, buttonOfTheOffer));
  await place.page.mouse.click(x, y, { count });
}

export async function pressAsSoonAsItIsShown(place: Place) {
  const { x, y } = await (
    await place.holder()
  ).evaluate(async (element, selector) => {
    const button = () => {
      const found = element.querySelector(selector);
      return found?.checkVisibility() === true ? found : undefined;
    };
    while (button() === undefined)
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    const box = button()?.getBoundingClientRect() ?? new DOMRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }, buttonOfTheOffer);
  await place.page.mouse.click(x, y);
}

export async function untilRested(place: Place) {
  await place.page.bringToFront();
  await eventually(async () => {
    await boxAt(place, buttonOfTheOffer);
  }, triesUntilAnAnswer);
  await (
    await elementAt(place, buttonOfTheOffer)
  ).evaluate((button) => button.scrollIntoView({ block: "nearest" }));
  await pause(longerThanTheRest);
}

export async function pressTheOffer(place: Place, count = 1) {
  await untilRested(place);
  await pressAtOnce(place, count);
}

export const keysThatPress = ["Enter", "Space"] as const;

export async function pressTheOfferByKey(
  place: Place,
  key: (typeof keysThatPress)[number],
) {
  await untilRested(place);
  await (await elementAt(place, buttonOfTheOffer)).focus();
  await untilRested(place);
  await place.page.keyboard.press(key);
}

export async function sendMoreWords(tooltip: Place) {
  const { keyboard } = tooltip.page;
  await tooltip.page.bringToFront();
  await (await elementAt(tooltip, "textarea")).focus();
  await keyboard.type("more words");
  await keyboard.press("Tab");
  await keyboard.press("Enter");
}

export async function pressToSee(place: Place, count = 1) {
  await place.page.bringToFront();
  await (await elementAt(place, ".place > button")).click({ count });
}

export async function pressTheAct(place: Place, name: string) {
  await untilShown(place, { acts: name });
  const buttons = await (
    await place.holder()
  ).$$(".sending > button, .buttons > button");
  for (const button of buttons)
    if (await button.isVisible()) {
      await button.click();
      return;
    }
}
