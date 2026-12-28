import assert from "node:assert/strict";

import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  actionIn,
  boxIn,
  eventually,
  pressTheActionIn,
} from "pebble/test/pebble-in-a-page";
import { twoParts } from "pebble/test/sending-in-a-page";
import type { Page } from "puppeteer-core";

const triesUntilAnAnswer = 500;

export const fieldOfTheChat =
  "::-p-aria([role='textbox'][name='이 페이지를 어떻게 바꿀까요?'])";

export async function pressInTheHint(page: Page) {
  await page.bringToFront();
  const button = await page.waitForSelector(
    '::-p-aria([role="button"][name="채팅 열기"])',
  );
  assert.ok(button, "the hint has no button");
  await button.click();
}

export async function theChatBeside(running: BrowserWithPebble, page: Page) {
  const { tabId } = await actionIn(page, running.extension);
  const target = await running.browser.waitForTarget((each) =>
    each.url().endsWith(`/chat.html?tab=${tabId}`),
  );
  const chat = await target.asPage();
  await chat.waitForSelector(fieldOfTheChat);
  await chat.waitForFunction(() => {
    const field = document.querySelector("textarea")?.getBoundingClientRect();
    return (
      field !== undefined &&
      field.width > 0 &&
      field.right <= innerWidth &&
      field.bottom <= innerHeight
    );
  });
  return chat;
}

export async function openTheChat(running: BrowserWithPebble, page: Page) {
  await pressInTheHint(page);
  return theChatBeside(running, page);
}

export async function openWithAChat(
  running: BrowserWithPebble,
  html: string = twoParts,
) {
  const page = await running.open(html);
  await pressTheActionIn(page, running.extension);
  return { page, chat: await openTheChat(running, page) };
}

export function shownInTheChat(chat: Page) {
  return chat.evaluate(() => {
    return {
      requests: Array.from(document.querySelectorAll(".request"), (each) => {
        const textAt = (selector: string) => {
          const shown = each.querySelector(selector);
          return shown?.checkVisibility() === true ? shown.textContent : "";
        };
        return {
          part: textAt(".part"),
          words: textAt(".words"),
          sentence: textAt(".answer > p"),
          text: textAt(".text"),
          isWaiting: each.querySelector("progress")?.checkVisibility() === true,
          acts: Array.from(each.querySelectorAll("button"))
            .filter((button) => button.checkVisibility())
            .map(({ textContent }) => textContent),
        };
      }),
      written: document.querySelector("textarea")?.value,
      sentence: document.querySelector("output")?.textContent,
      focused: document.activeElement?.localName,
    };
  });
}

type InTheChat = Awaited<ReturnType<typeof shownInTheChat>>;

export async function untilTheChatShows(
  chat: Page,
  expected: Partial<InTheChat>,
) {
  await eventually(async () => {
    assert.partialDeepStrictEqual(await shownInTheChat(chat), expected);
  }, triesUntilAnAnswer);
}

export async function untilTheChatTells(
  chat: Page,
  expected: Partial<InTheChat["requests"][number]>[],
) {
  await eventually(async () => {
    const { requests } = await shownInTheChat(chat);
    assert.equal(requests.length, expected.length);
    assert.partialDeepStrictEqual(requests, expected);
  }, triesUntilAnAnswer);
}

export async function pressInTheChat(chat: Page, name: string, count = 1) {
  const button = await chat.waitForSelector(
    `::-p-aria([role="button"][name="${name}"])`,
  );
  assert.ok(button, `the chat has no button ${name}`);
  await button.click({ count });
}

export async function buttonAtARequest(
  chat: Page,
  words: string,
  name: string,
) {
  const button = await chat.waitForFunction(
    (wanted, label) =>
      Array.from(document.querySelectorAll(".request"))
        .filter((each) => each.querySelector(".words")?.textContent === wanted)
        .flatMap((each) => Array.from(each.querySelectorAll("button")))
        .find((each) => each.textContent === label && each.checkVisibility()),
    {},
    words,
    name,
  );
  const element = button.asElement();
  assert.ok(element, `no button ${name} at ${words}`);
  return element.toElement("button");
}

export async function placesInTheLog(chat: Page) {
  return {
    ...(await chat.$eval(".log", (log) => ({
      scrolled: log.scrollTop,
      isScrollable: log.scrollHeight > log.clientHeight,
    }))),
    log: await boxIn(chat, ".log"),
    answer: await boxIn(chat, ".request:last-child .answer"),
  };
}

export function isWhollySeen(chat: Page, selector: string) {
  return chat.$eval(selector, (element) => {
    const log = element.closest(".log")?.getBoundingClientRect();
    const { top, bottom } = element.getBoundingClientRect();
    return log !== undefined && top >= log.top && bottom <= log.bottom;
  });
}

export async function writeInTheChat(chat: Page, words: string) {
  await chat.click(fieldOfTheChat);
  await chat.keyboard.type(words);
}

export async function sendInTheChat(chat: Page, words: string) {
  await writeInTheChat(chat, words);
  await pressInTheChat(chat, "보내기");
  await untilTheChatShows(chat, { written: "" });
}

export async function closeTheChat(chat: Page) {
  const closed = new Promise((resolve) => {
    chat.once("close", resolve);
  });
  await chat.evaluate(() => {
    setTimeout(() => window.close(), 0);
  });
  await closed;
}
