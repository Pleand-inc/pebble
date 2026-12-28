import assert from "node:assert/strict";

import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { eventually } from "pebble/test/pebble-in-a-page";
import type { Page } from "puppeteer-core";

const field = "::-p-aria([role='textbox'][name='서버 주소'])";

export const connected = "연결했어요. 페이지로 돌아가서 보내 주세요";

export async function openTheOptions({
  browser,
  extension,
}: Pick<BrowserWithPebble, "browser" | "extension">) {
  const page = await browser.newPage();
  await page.goto(`chrome-extension://${extension.id}/options.html`);
  await page.waitForSelector(field);
  return page;
}

export function shownInTheOptions(page: Page) {
  return page.evaluate(() => {
    const [boxOfTheText, boxOfTheField, boxOfTheButton] = [
      "p",
      "input",
      "button",
    ].map((selector) => {
      const shown = document.querySelector(selector);
      if (shown === null) throw new Error(`the options hold no ${selector}`);
      const { x, y, width, height } = shown.getBoundingClientRect();
      return { x, y, width, height };
    });
    return {
      written: document.querySelector("input")?.value,
      sentence: document.querySelector("output")?.textContent,
      buttons: [...document.querySelectorAll("button")]
        .filter((each) => each.checkVisibility())
        .map((each) => each.textContent),
      whatGoesOut: document.querySelector("p")?.textContent,
      boxes: {
        whatGoesOut: boxOfTheText,
        field: boxOfTheField,
        connecting: boxOfTheButton,
      },
    };
  });
}

export async function untilTheOptionsSay(page: Page, sentence: string) {
  await eventually(async () => {
    assert.equal((await shownInTheOptions(page)).sentence, sentence);
  });
}

export async function press(page: Page, name: string) {
  await page.bringToFront();
  const button = await page.waitForSelector(
    `::-p-aria([role="button"][name="${name}"])`,
  );
  assert.ok(button, `no button ${name}`);
  await button.click();
}

export async function writeAnAddress(page: Page, address: string) {
  await page.bringToFront();
  await page.click(field, { count: 3 });
  await page.keyboard.press("Backspace");
  await page.keyboard.type(address);
}

export async function connectIn(page: Page, address: string) {
  await page.$eval("output", (output) => output.replaceChildren());
  await writeAnAddress(page, address);
  await press(page, "연결");
  await untilTheOptionsSay(page, connected);
}

export async function connect(running: BrowserWithPebble, address: string) {
  const page = await openTheOptions(running);
  await connectIn(page, address);
  await page.close();
}

export async function disconnect(running: BrowserWithPebble) {
  const page = await openTheOptions(running);
  if ((await shownInTheOptions(page)).buttons.includes("연결 해제")) {
    await press(page, "연결 해제");
    await untilTheOptionsSay(page, "연결을 해제했어요");
  }
  await page.close();
}
