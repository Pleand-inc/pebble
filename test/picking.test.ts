import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { openTheChat } from "pebble/test/chat-of-pebble";
import { contrastOf } from "pebble/test/contrast";
import {
  change,
  draft,
  openWithADraft,
  placeAt,
  redPart,
  talk,
} from "pebble/test/draft-of-a-server";
import { connect, disconnect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  boxIn,
  buttonOfPebble,
  click,
  composeALetter,
  eventually,
  heardIn,
  listeningTo,
  middleOf,
  pageOf,
  pointAt,
  pressInPebble,
  pressTheActionIn,
  shownIn,
  styleIn,
  untilDrawn,
} from "pebble/test/pebble-in-a-page";
import {
  openAndSend,
  untilTheHintSays,
  untilTold,
} from "pebble/test/sending-in-a-page";
import { startAServer, working } from "pebble/test/server-for-pebble";
import {
  openTheList,
  toolsIn,
  usualTools,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

const pointing = "의견 남기기";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

async function openWithPebbleOn(html: string) {
  const page = await running.open(html);
  await pressTheActionIn(page, running.extension);
  return page;
}

async function assertOutlined(page: Page, selector: string) {
  const box = await boxIn(page, selector);
  assert.ok(box.width > 0, `${selector} is not shown`);
  assert.deepEqual((await shownIn(page))?.pointed, box);
}

async function assertNothingPicked(page: Page) {
  const shown = await shownIn(page);
  assert.ok(shown?.hint, "pebble is not on");
  assert.equal(shown.tooltip, null);
  assert.equal(shown.picked, null);
}

const room = '<div style="height: 3000px"></div>';
const link =
  '<a id="link" href="/elsewhere" style="display: inline-block">link</a>';

test("picking: The pointer moves from part to part", async () => {
  const page = await openWithPebbleOn(
    pageOf('<p id="part"><b id="word">word</b> and the rest</p>'),
  );
  await pointAt(page, "#word");
  await assertOutlined(page, "#word");
  await pointAt(page, "#part");
  await assertOutlined(page, "#part");
  await page.mouse.move(-5, -5);
  await eventually(async () => {
    assert.equal((await shownIn(page))?.pointed, null);
  });
});

test("picking: A part inside an open shadow root", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<div id="holder"></div>',
      "",
      "holder.attachShadow({ mode: 'open' }).innerHTML = '<p>above</p><p id=\"inner\">inner</p>';",
    ),
  );
  await pointAt(page, "#holder >>> #inner");
  await assertOutlined(page, "#holder >>> #inner");
});

test("picking: A menu that the page opens under the pointer", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<nav style="width: 200px"><p id="heading">menu</p><ul><li id="entry">entry</li></ul></nav>',
      "p, ul { margin: 0 } nav ul { display: none } nav:hover ul { display: block }",
    ),
  );
  await pointAt(page, "#heading");
  await pointAt(page, "#entry");
  await assertOutlined(page, "#entry");
});

test("picking: The pointer over the tooltip", async () => {
  const page = await openWithPebbleOn(
    pageOf('<p id="part">part</p><div id="below" style="height: 600px"></div>'),
  );
  await click(page, "#part");
  await pointAt(page, "#below");
  await assertOutlined(page, "#below");
  const shown = await shownIn(page);
  assert.ok(shown?.field);
  const { x, y } = middleOf(shown.field);
  await page.mouse.move(x, y);
  assert.equal((await shownIn(page))?.pointed, null);
  assert.deepEqual((await shownIn(page))?.picked, await boxIn(page, "#part"));
});

test("picking: The page scrolls under a pointer at rest", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<div id="first"></div><div id="second"></div>',
      "div { height: 1000px }",
    ),
  );
  await page.mouse.move(500, 300);
  assert.equal((await shownIn(page))?.pointed?.y, 0);
  await page.mouse.wheel({ deltaY: 900 });
  await eventually(async () => {
    const [shown, second] = [await shownIn(page), await boxIn(page, "#second")];
    assert.equal(second.y, 100);
    assert.deepEqual(shown?.pointed, { ...second, height: 700 });
  });
});

test("picking: The page scrolls after a pick", async () => {
  const page = await openWithPebbleOn(
    pageOf(`<p id="part" style="margin-top: 300px">part</p>${room}`),
  );
  await click(page, "#part");
  await page.evaluate(() => scrollBy(0, 200));
  assert.equal((await boxIn(page, "#part")).y, 100);
  await assertPicked(page, "#part");
});

test("picking: The page changes the part", async () => {
  const page = await openWithPebbleOn(pageOf('<p id="part">part</p>'));
  await click(page, "#part");
  await page.evaluate(() => {
    const part = document.querySelector("p");
    part?.setAttribute("style", "margin: 150px; width: 400px; height: 90px");
  });
  assert.deepEqual(await boxIn(page, "#part"), {
    x: 150,
    y: 150,
    width: 400,
    height: 90,
  });
  await assertPicked(page, "#part");
});

test("picking: A part larger than the window", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<div id="part"></div>',
      "body { overflow: hidden } div { margin: -50px; width: 2000px; height: 2000px }",
    ),
  );
  await page.mouse.move(500, 400);
  assert.deepEqual((await shownIn(page))?.pointed, {
    x: 0,
    y: 0,
    width: 1000,
    height: 800,
  });
});

test("picking: Every shade of the page", async () => {
  const page = await openWithPebbleOn(pageOf('<p id="part">part</p>'));
  await click(page, "#part");
  const style = await styleIn(page, ".picked");
  const [dark, light] = [style["border-top-color"], style["outline-color"]];
  assert.ok(dark !== undefined && light !== undefined);
  assert.deepEqual(
    [
      style["border-top-width"],
      style["border-top-style"],
      style["outline-width"],
      style["outline-style"],
      style["outline-offset"],
    ],
    ["2px", "solid", "1px", "solid", "-3px"],
  );
  for (let shade = 0; shade <= 255; shade += 1) {
    const color = `rgb(${shade}, ${shade}, ${shade})` as const;
    const best = Math.max(contrastOf(dark, color), contrastOf(light, color));
    assert.ok(best >= 3, `${color}: ${best}`);
  }
});

test("picking: A link that the page listens to", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      link,
      "",
      listeningTo(
        "pointerdown mousedown focus pointerup mouseup click",
        "link",
      ),
    ),
  );
  const address = page.url();
  await click(page, "#link");
  await assertPicked(page, "#link");
  assert.equal(page.url(), address);
  assert.deepEqual(await heardIn(page), []);
});

test("picking: A button that sends a form", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<form id="form"><button id="button">button</button></form>',
      "",
      listeningTo("submit", "form"),
    ),
  );
  await click(page, "#button");
  await assertPicked(page, "#button");
  assert.deepEqual(await heardIn(page), []);
});

test("picking: A button that is disabled", async () => {
  const page = await openWithPebbleOn(
    pageOf('<button id="button" disabled>button</button>'),
  );
  await click(page, "#button");
  await assertPicked(page, "#button");
});

test("picking: A tap of a finger", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      link,
      "",
      listeningTo("touchstart touchend pointerdown click", "link"),
    ),
  );
  const address = page.url();
  const { x, y } = middleOf(await boxIn(page, "#link"));
  await page.touchscreen.tap(x, y);
  await assertPicked(page, "#link");
  assert.equal(page.url(), address);
  assert.deepEqual(await heardIn(page), []);
});

test("picking: A press that ends over another part", async () => {
  const page = await openWithPebbleOn(
    pageOf('<p id="first">first</p><p id="second">second</p>'),
  );
  await pointAt(page, "#first");
  await page.mouse.down();
  await pointAt(page, "#second");
  await page.mouse.up();
  await assertPicked(page, "#second");
  assert.equal(await page.evaluate(() => String(getSelection())), "");
});

test("picking: The secondary button and the middle button", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<p id="part">part</p>',
      "",
      listeningTo("pointerdown mousedown contextmenu auxclick", "part"),
    ),
  );
  const { x, y } = middleOf(await boxIn(page, "#part"));
  await page.mouse.click(x, y, { button: "right" });
  await page.mouse.click(x, y, { button: "middle" });
  assert.deepEqual(await heardIn(page), [
    "pointerdown",
    "mousedown",
    "contextmenu",
    "auxclick",
    "pointerdown",
    "mousedown",
    "auxclick",
  ]);
  await assertNothingPicked(page);
});

test("picking: A click made by the page", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<button id="button">button</button>',
      "",
      listeningTo("click", "button"),
    ),
  );
  await pointAt(page, "#button");
  await page.$eval("#button", (button) => {
    if (button instanceof HTMLElement) button.click();
  });
  assert.deepEqual(await heardIn(page), ["click"]);
  await assertNothingPicked(page);
});

function pageWithAFrame(inside: string, over = "") {
  const address = running.addressAtAnotherSiteOf(inside);
  return pageOf(
    `<iframe id="frame" src="${address}"></iframe>${over}`,
    "iframe { position: absolute; left: 100px; top: 50px; width: 400px; height: 200px; border: 0 } #label { position: absolute; left: 150px; top: 100px; margin: 0 }",
  );
}

async function frameInside(page: Page) {
  const frame = page.frames().find((each) => each !== page.mainFrame());
  assert.ok(frame, "the page holds no frame");
  await frame.waitForSelector("body > *");
  return frame;
}

test("picking: A click on a frame of another site", async () => {
  const page = await openWithPebbleOn(
    pageWithAFrame(
      pageOf(
        '<button id="button" style="width: 400px; height: 200px">button</button>',
        "",
        listeningTo("pointerdown click", "button"),
      ),
    ),
  );
  const frame = await frameInside(page);
  await pointAt(page, "#frame");
  await assertOutlined(page, "#frame");
  await click(page, "#frame");
  await assertPicked(page, "#frame");
  assert.deepEqual(await frame.evaluate("heard"), []);
});

test("picking: A part over a frame", async () => {
  const page = await openWithPebbleOn(
    pageWithAFrame(pageOf("<p>inside</p>"), '<p id="label">label</p>'),
  );
  await pointAt(page, "#label");
  await assertOutlined(page, "#label");
  await click(page, "#label");
  await assertPicked(page, "#label");
});

test("picking: A field inside a frame", async () => {
  const page = await openWithPebbleOn(
    pageWithAFrame(
      pageOf('<input id="field">', "", listeningTo("keydown", "field")),
    ),
  );
  const frame = await frameInside(page);
  await frame.focus("#field");
  await page.keyboard.press("a");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.deepEqual(await frame.evaluate("heard"), [
    "keydown",
    "keydown",
    "keydown",
  ]);
  assert.equal(await frame.evaluate("field.value"), "a");
  await assertNothingPicked(page);
});

test("picking: A link reached with Tab", async () => {
  const page = await openWithPebbleOn(
    pageOf(`<p>part</p><button>button</button>${link}`),
  );
  const address = page.url();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await assertOutlined(page, "#link");
  await page.keyboard.press("Enter");
  await assertPicked(page, "#link");
  assert.equal(page.url(), address);
});

test("picking: A link that has the focus before", async () => {
  const page = await running.open(pageOf(`<p>part</p>${link}`));
  const address = page.url();
  await page.focus("#link");
  await pressTheActionIn(page, running.extension);
  await assertOutlined(page, "#link");
  await page.keyboard.press("Enter");
  await assertPicked(page, "#link");
  assert.equal(page.url(), address);
});

test("picking: Space on a button", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<form id="form"><button id="button">button</button></form>',
      "",
      listeningTo("submit", "form"),
    ),
  );
  await page.focus("#button");
  await page.keyboard.press("Space");
  await assertPicked(page, "#button");
  assert.deepEqual(await heardIn(page), []);
});

const pageThatListensToKeys = pageOf(
  '<p id="part">part</p><p id="other">other</p>',
  "",
  listeningTo("keydown keyup", "document"),
);

test("picking: Escape while a tooltip stands", async () => {
  const page = await openWithPebbleOn(pageThatListensToKeys);
  await click(page, "#part");
  await page.keyboard.press("Escape");
  await pointAt(page, "#other");
  await assertNothingPicked(page);
  await assertOutlined(page, "#other");
  assert.deepEqual(await heardIn(page), []);
});

test("picking: Escape while nothing is picked", async () => {
  const page = await openWithPebbleOn(pageThatListensToKeys);
  await pointAt(page, "#part");
  await page.keyboard.press("Escape");
  assert.partialDeepStrictEqual(await toolsIn(page), {
    tools: usualTools,
    on: [],
    isPointed: false,
  });
  assert.deepEqual(await heardIn(page), []);
  await page.keyboard.press("Escape");
  assert.deepEqual(await heardIn(page), ["keydown", "keyup"]);
  assert.deepEqual((await toolsIn(page)).tools, usualTools);
});

test("picking: Escape over an open dialog of the page", async () => {
  const page = await openWithPebbleOn(
    pageOf(
      '<dialog id="dialog"><p id="part">part</p></dialog>',
      "",
      "dialog.showModal();",
    ),
  );
  await click(page, "#part");
  await assertPicked(page, "#part");
  await page.keyboard.press("Escape");
  await assertNothingPicked(page);
  assert.equal(await page.evaluate("dialog.open"), true);
});

test("picking: Escape while a letter is composed", async () => {
  const page = await openWithPebbleOn(
    pageOf('<input id="field"><p id="part">part</p>'),
  );
  await page.focus("#field");
  await composeALetter(page);
  await page.keyboard.press("Escape");
  await assertNothingPicked(page);
  assert.deepEqual((await toolsIn(page)).on, [pointing]);
  await click(page, "#part");
  await composeALetter(page);
  await page.keyboard.press("Escape");
  await assertPicked(page, "#part");
});

test("picking: Escape held down", async () => {
  const page = await openWithPebbleOn(pageThatListensToKeys);
  await click(page, "#part");
  await page.keyboard.down("Escape");
  await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
  await assertNothingPicked(page);
  assert.deepEqual((await toolsIn(page)).on, [pointing]);
  assert.deepEqual(await heardIn(page), []);
});

test("picking: Escape with the list open", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { page } = shop;
  await openTheList(page);
  await click(page, "#part");
  await assertPicked(page, "#part");
  await page.keyboard.press("Escape");
  await assertNothingPicked(page);
  assert.ok((await toolsIn(page)).list);
  await page.keyboard.press("Escape");
  const { list, on } = await toolsIn(page);
  assert.deepEqual({ list, on }, { list: undefined, on: [pointing] });
  await page.keyboard.press("Escape");
  assert.deepEqual((await toolsIn(page)).on, []);
});

test("picking: The pointer over the bar, the list and a pin", async () => {
  const place = placeAt("#part", { x: 0.9, y: 0.9 });
  using shop = await openWithADraft(
    running,
    draft([change([redPart])], { talks: [talk({ place })] }),
  );
  const { page } = shop;
  await openTheList(page);
  const { bar, boxOfTheList, pins } = await toolsIn(page);
  for (const box of [bar, boxOfTheList, pins[0]?.box]) {
    assert.ok(box);
    await pointAt(page, "#part");
    await assertOutlined(page, "#part");
    const { x, y } = middleOf(box);
    await page.mouse.move(x, y);
    assert.equal((await toolsIn(page)).isPointed, false);
  }
});

const hint = '::-p-aria([role="status"])';

async function textOfTheHint(page: Page) {
  await untilDrawn(page);
  const found = await page.$$(hint);
  const texts = await Promise.all(
    found.map((each) => each.evaluate(({ textContent }) => textContent)),
  );
  return texts.filter((text) => text !== "");
}

const sentence = "바꿀 곳을 눌러 주세요";

test("picking: No tool in the hand", async () => {
  const page = await openWithPebbleOn(pageOf('<p id="part">part</p>'));
  await pressInPebble(page, pointing);
  assert.equal((await toolsIn(page)).boxOfTheHint, undefined);
  await pressInPebble(page, pointing);
  assert.equal((await toolsIn(page)).hint, sentence);
});

test("picking: Before and after a pick", async () => {
  await disconnect(running);
  const page = await openWithPebbleOn(pageOf('<p id="part">part</p>'));
  assert.deepEqual(await textOfTheHint(page), [sentence]);
  await click(page, "#part");
  assert.deepEqual(await textOfTheHint(page), []);
  assert.equal((await shownIn(page))?.hint, null);
  await page.keyboard.press("Escape");
  assert.deepEqual(await textOfTheHint(page), [sentence]);
});

test("picking: The place of the hint", async () => {
  const page = await openWithPebbleOn(pageOf('<p id="part">part</p>'));
  for (const width of [1000, 320]) {
    await page.setViewport({ width, height: 800 });
    const { bar, boxOfTheHint } = await toolsIn(page);
    assert.ok(bar && boxOfTheHint);
    for (const { x, width: wide } of [bar, boxOfTheHint])
      assert.ok(x >= 0 && x + wide <= width, `${width} pixels`);
    assert.equal(bar.y + bar.height, 800 - 16);
    assert.ok(boxOfTheHint.y + boxOfTheHint.height < bar.y);
  }
});

test("picking: The hint while the server works", async () => {
  using server = await startAServer();
  server.answers(working);
  await connect(running, server.address);
  const page = await openAndSend(running);
  await untilTold(page, { act: "그만 기다리기" });
  await page.keyboard.press("Escape");
  await untilTheHintSays(page, "서버가 작업하는 중이에요");
  const chat = await openTheChat(running, page);
  assert.equal(await chat.$eval("h1", (title) => title.textContent), "채팅");
});

const partAtTheFoot = pageOf(
  '<p id="part">part</p>',
  "p { position: absolute; bottom: 0; margin: 0; width: 100%; height: 160px }",
);

test("picking: The pointer over the button of the hint", async () => {
  using shop = await openWithADraft(running, draft(), partAtTheFoot);
  const { page } = shop;
  const button = await (await buttonOfPebble(page, "허용")).boundingBox();
  assert.ok(button);
  await page.mouse.move(20, 780);
  await assertOutlined(page, "#part");
  const { x, y } = middleOf(button);
  await page.mouse.move(x, y);
  assert.equal((await toolsIn(page)).isPointed, false);
});

test("picking: A part under the hint", async () => {
  const page = await openWithPebbleOn(partAtTheFoot);
  const box = (await toolsIn(page)).boxOfTheHint;
  assert.ok(box);
  const { x, y } = middleOf(box);
  await page.mouse.click(x, y);
  await assertPicked(page, "#part");
});
