import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import type { Box } from "pebble/src/boxes";
import { words as wordsOfPebble } from "pebble/src/words";
import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { contrastOf, isLight } from "pebble/test/contrast";
import { connect, disconnect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  boxIn,
  click,
  composeALetter,
  eventually,
  heardIn,
  listeningTo,
  middleOf,
  pageOf,
  pointAt,
  pressSend,
  pressTheActionIn,
  pressTheButton,
  shownIn,
  styleIn,
} from "pebble/test/pebble-in-a-page";
import {
  openAndSend,
  toldIn,
  twoParts,
  untilReceived,
  untilTold,
} from "pebble/test/sending-in-a-page";
import { answering, startAServer } from "pebble/test/server-for-pebble";
import { TargetType } from "puppeteer-core";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const withoutAServer = "연결된 서버가 없어서 보내지 못했어요";
const withoutWords = "바꿀 내용을 적어 주세요";
const link =
  '<a id="link" href="/elsewhere" style="display: inline-block">link</a>';
const room = '<div style="height: 3000px"></div>';
const partInTheMiddle = pageOf(
  '<p id="part">part</p>',
  "p { position: absolute; left: 200px; top: 300px; width: 100px; height: 40px; margin: 0 }",
);

async function openAndPick(html: string, selector = "#part") {
  const page = await running.open(html);
  await pressTheActionIn(page, running.extension);
  await click(page, selector);
  await assertPicked(page, selector);
  return page;
}

async function tooltipIn(page: Page) {
  const shown = await shownIn(page);
  assert.ok(shown?.tooltip && shown.field && shown.button, "no tooltip");
  const { words, sentence, focused, field, button, tooltip } = shown;
  return { words, sentence, focused, field, button, ...tooltip };
}

async function assertUnder(page: Page, selector: string) {
  const [part, tooltip] = [await boxIn(page, selector), await tooltipIn(page)];
  assert.equal(tooltip.y, part.y + part.height + 8);
  assert.equal(tooltip.x, Math.max(part.x, 8));
}

async function placeOfTheTooltip(page: Page) {
  const { x, y } = await tooltipIn(page);
  return { x, y };
}

async function assertDrawnOnTop(page: Page, box: Box, className: string) {
  const session = await page.createCDPSession();
  const { backendNodeId } = await session.send("DOM.getNodeForLocation", {
    x: Math.round(box.x + box.width / 2),
    y: Math.ceil(box.y),
    ignorePointerEventsNone: true,
  });
  const { node } = await session.send("DOM.describeNode", { backendNodeId });
  await session.detach();
  assert.ok(node.attributes?.includes(className), String(node.attributes));
}

test("tooltip: A part is picked", async () => {
  const page = await openAndPick(twoParts);
  assert.ok(
    await page.$(
      '::-p-aria([role="dialog"][name="이 부분을 어떻게 바꿀까요?"])',
    ),
  );
  assert.ok(
    await page.$(
      '::-p-aria([role="textbox"][name="이 부분을 어떻게 바꿀까요?"])',
    ),
  );
  assert.ok(await page.$('::-p-aria([role="button"][name="보내기"])'));
  await page.keyboard.type("a");
  assert.equal((await tooltipIn(page)).words, "a");
  await pointAt(page, "#other");
  const [picked, pointed] = [
    await styleIn(page, ".picked"),
    await styleIn(page, ".pointed"),
  ];
  assert.notEqual(picked["background-color"], pointed["background-color"]);
});

test("tooltip: A part is picked after a pick ended", async () => {
  const page = await openAndPick(twoParts);
  await page.keyboard.type("words");
  await page.keyboard.press("Escape");
  await click(page, "#other");
  assert.equal((await tooltipIn(page)).words, "");
});

test("tooltip: Another part is picked while words stand in the field", async () => {
  const page = await openAndPick(
    pageOf(
      '<p id="part">part</p><p id="other" style="margin-top: 400px">other</p>',
    ),
  );
  await page.keyboard.type("words");
  await click(page, "#other");
  await assertPicked(page, "#other");
  await assertUnder(page, "#other");
  const { words, focused } = await tooltipIn(page);
  assert.deepEqual({ words, focused }, { words: "words", focused: "textarea" });
  assert.equal((await page.$$('::-p-aria([role="dialog"])')).length, 1);
});

test("tooltip: The same part is picked again", async () => {
  const page = await openAndPick(twoParts);
  await page.keyboard.type("words");
  await click(page, "#part");
  await assertPicked(page, "#part");
  const { words, focused } = await tooltipIn(page);
  assert.deepEqual({ words, focused }, { words: "words", focused: "textarea" });
});

test("tooltip: Another part is picked with the keyboard", async () => {
  const page = await openAndPick(pageOf(`${link}<p id="part">part</p>`));
  await page.keyboard.type("words");
  for (let presses = 0; presses < 5; presses += 1) {
    if (await page.$eval("#link", (each) => each.matches(":focus"))) break;
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  await assertPicked(page, "#link");
  const { words, focused } = await tooltipIn(page);
  assert.deepEqual({ words, focused }, { words: "words", focused: "textarea" });
});

test("tooltip: A link was focused before the pick", async () => {
  const page = await running.open(
    pageOf(
      `${link}<div style="height: 1000px"></div><p id="part">part</p>${room}`,
    ),
  );
  await page.focus("#link");
  await page.evaluate(() => scrollTo(0, 800));
  await pressTheActionIn(page, running.extension);
  await click(page, "#part");
  await assertPicked(page, "#part");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "link");
  assert.equal(await page.evaluate(() => scrollY), 800);
});

test("tooltip: Room under the part", async () => {
  const page = await openAndPick(partInTheMiddle);
  assert.deepEqual(await placeOfTheTooltip(page), { x: 200, y: 348 });
});

test("tooltip: No room under the part", async () => {
  const page = await openAndPick(
    pageOf(
      '<p id="part">part</p>',
      "p { position: absolute; bottom: 0; margin: 0; height: 40px }",
    ),
  );
  const { y, height } = await tooltipIn(page);
  assert.equal(y + height, 800 - 40 - 8);
});

test("tooltip: A part higher than the window", async () => {
  const page = await running.open(
    pageOf('<div id="part" style="height: 3000px"></div>'),
  );
  await pressTheActionIn(page, running.extension);
  await page.mouse.click(500, 400);
  const { y, height } = await tooltipIn(page);
  assert.equal(y + height, 800 - 8);
});

test("tooltip: The page scrolls", async () => {
  const page = await openAndPick(
    pageOf(
      `<div id="area"><div style="height: 300px"></div><p id="part">part</p>${room}</div>${room}`,
      "#area { height: 500px; overflow: auto }",
    ),
  );
  await assertUnder(page, "#part");
  const { y } = await boxIn(page, "#part");
  await page.$eval("#area", (area) => area.scrollBy(0, 100));
  await assertUnder(page, "#part");
  await page.evaluate(() => scrollBy(0, 50));
  await assertUnder(page, "#part");
  assert.equal((await boxIn(page, "#part")).y, y - 150);
});

test("tooltip: The window changes its size", async () => {
  const page = await openAndPick(
    pageOf(
      '<p id="part">part</p>',
      "p { position: fixed; left: 50%; top: 50%; margin: 0 }",
    ),
  );
  await assertUnder(page, "#part");
  await page.setViewport({ width: 800, height: 600 });
  assert.equal((await boxIn(page, "#part")).x, 400);
  await assertUnder(page, "#part");
});

test("tooltip: The page moves the part", async () => {
  const page = await openAndPick(pageOf('<p id="part">part</p>'));
  const { y } = await boxIn(page, "#part");
  await page.evaluate(() => {
    const added = document.createElement("div");
    added.style.height = "200px";
    document.body.prepend(added);
  });
  assert.notEqual((await boxIn(page, "#part")).y, y);
  await assertUnder(page, "#part");
});

test("tooltip: The page takes the part out", async () => {
  const page = await openAndPick(partInTheMiddle);
  await page.keyboard.type("words");
  const place = await placeOfTheTooltip(page);
  await page.$eval("#part", (part) => part.remove());
  assert.deepEqual(await placeOfTheTooltip(page), place);
  assert.equal((await tooltipIn(page)).words, "words");
  assert.equal((await shownIn(page))?.picked, null);
});

test("tooltip: The page hides the part and shows it again", async () => {
  const page = await openAndPick(partInTheMiddle);
  const setTheStyle = (style: string) =>
    page.$eval(
      "#part",
      (part, text) => part.setAttribute("style", text),
      style,
    );
  await page.keyboard.type("words");
  const place = await placeOfTheTooltip(page);
  await setTheStyle("display: none");
  assert.deepEqual(await placeOfTheTooltip(page), place);
  assert.equal((await tooltipIn(page)).words, "words");
  assert.equal((await shownIn(page))?.picked, null);
  await setTheStyle("left: 400px; top: 100px");
  await assertPicked(page, "#part");
  await assertUnder(page, "#part");
});

test("tooltip: A part that is scrolled out of the window", async () => {
  const page = await openAndPick(
    pageOf(
      `<div style="height: 1500px"></div><p id="part">part</p>${room}`,
      "",
      "scrollTo(0, 1200);",
    ),
  );
  await page.evaluate(() => scrollTo(0, 2500));
  assert.equal((await tooltipIn(page)).y, 8);
  await page.evaluate(() => scrollTo(0, 0));
  const { y, height } = await tooltipIn(page);
  assert.equal(y + height, 800 - 8);
});

test("tooltip: A part at the right edge", async () => {
  const page = await openAndPick(
    pageOf(
      '<p id="part">part</p>',
      "p { position: absolute; right: 0; margin: 0 }",
    ),
  );
  const { x, width } = await tooltipIn(page);
  assert.equal(x + width, 1000 - 8);
});

test("tooltip: A window that becomes narrow and low", async () => {
  const page = await openAndPick(partInTheMiddle);
  await page.setViewport({ width: 320, height: 256 });
  const { x, y, width, height, button } = await tooltipIn(page);
  assert.ok(x >= 8 && y >= 8, `${x}, ${y}`);
  assert.ok(x + width <= 312 && y + height <= 248, `${width}, ${height}`);
  assert.ok(button.y + button.height <= y + height);
});

test("tooltip: A window lower than the tooltip", async () => {
  const page = await openAndPick(partInTheMiddle);
  await page.setViewport({ width: 320, height: 120 });
  await page.keyboard.press("Tab");
  const { y, height, button, focused } = await tooltipIn(page);
  assert.deepEqual({ y, height }, { y: 8, height: 104 });
  assert.equal(focused, "button");
  assert.ok(button.y >= y && button.y + button.height <= y + height);
});

test("tooltip: A page with a shortcut for a letter", async () => {
  const kinds = "keydown keyup beforeinput input pointerdown click paste";
  const page = await openAndPick(
    pageOf('<p id="part">part</p>', "", listeningTo(kinds, "document")),
  );
  await page.keyboard.type("words");
  const modifier = process.platform === "darwin" ? "Meta" : "Control";
  await page.keyboard.down(modifier);
  await page.keyboard.press("a", { commands: ["SelectAll"] });
  await page.keyboard.press("c", { commands: ["Copy"] });
  await page.keyboard.press("v", { commands: ["Paste"] });
  await page.keyboard.press("v", { commands: ["Paste"] });
  await page.keyboard.up(modifier);
  await pressSend(page);
  await untilTold(page, { words: "wordswords", sentence: withoutAServer });
  assert.deepEqual(await heardIn(page), []);
});

test("tooltip: A page that keeps the focus in a box of its own", async () => {
  const page = await openAndPick(
    pageOf(
      '<input id="own"><p id="part">part</p>',
      "",
      "document.addEventListener('focusin', ({ target }) => { if (target !== own) own.focus(); }); own.focus();",
    ),
  );
  await page.keyboard.type("words");
  assert.equal((await tooltipIn(page)).words, "words");
});

test("tooltip: A list that closes when its field loses the focus", async () => {
  const page = await running.open(
    pageOf(
      '<input id="search"><ul id="list"><li id="entry">entry</li></ul>',
      "",
      "search.addEventListener('blur', () => list.remove()); search.addEventListener('focusout', () => list.remove());",
    ),
  );
  await page.focus("#search");
  await pressTheActionIn(page, running.extension);
  await click(page, "#entry");
  await assertPicked(page, "#entry");
  await assertUnder(page, "#entry");
});

test("tooltip: Enter while the pointer rests on another part", async () => {
  const page = await openAndPick(twoParts);
  await pointAt(page, "#other");
  await page.keyboard.type("one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  const { words, sentence } = await tooltipIn(page);
  assert.deepEqual({ words, sentence }, { words: "one\ntwo", sentence: "" });
  await assertPicked(page, "#part");
});

test("tooltip: Enter while a letter is composed", async () => {
  const page = await openAndPick(twoParts);
  await pointAt(page, "#other");
  await composeALetter(page);
  await page.keyboard.press("Enter");
  assert.equal((await tooltipIn(page)).sentence, "");
  await assertPicked(page, "#part");
});

const dialogOfThePage = pageOf(
  '<dialog id="dialog"><p id="part">part</p><div style="height: 400px"></div></dialog>',
);

async function openTheDialogAndPick() {
  const page = await running.open(dialogOfThePage);
  await pressTheActionIn(page, running.extension);
  await page.evaluate("dialog.showModal()");
  await click(page, "#part");
  await assertPicked(page, "#part");
  await page.keyboard.type("words");
  return page;
}

test("tooltip: A part of a modal dialog", async () => {
  const page = await openTheDialogAndPick();
  const shown = await shownIn(page);
  assert.ok(shown?.picked && shown.tooltip);
  await assertDrawnOnTop(page, shown.picked, "outline picked");
  await assertDrawnOnTop(page, shown.tooltip, "tooltip");
  assert.equal(shown.words, "words");
});

test("tooltip: A popover that the page opened later", async () => {
  const page = await running.open(
    pageOf(
      '<div id="popover" popover="manual"><p id="part">part</p></div>',
      "[popover] { inset: 0; width: auto; height: auto; border: 0 }",
    ),
  );
  await pressTheActionIn(page, running.extension);
  await page.evaluate("popover.showPopover()");
  await pointAt(page, "#part");
  const shown = await shownIn(page);
  assert.ok(shown?.pointed && shown.hint);
  await assertDrawnOnTop(page, shown.pointed, "outline pointed");
  await assertDrawnOnTop(page, shown.hint, "hint");
});

test("tooltip: A popover that closes at a press outside of it", async () => {
  const page = await running.open(
    pageOf(
      '<div id="popover" popover="auto"><p id="part">part</p></div>',
      "",
      "popover.showPopover();",
    ),
  );
  await pressTheActionIn(page, running.extension);
  await click(page, "#part");
  const { x, y } = middleOf((await tooltipIn(page)).field);
  await page.mouse.click(x, y);
  assert.equal(await page.evaluate("popover.matches(':popover-open')"), true);
  await assertPicked(page, "#part");
  await assertUnder(page, "#part");
});

async function assertThatTheTooltipIsBack(page: Page) {
  await eventually(async () => {
    const { words, focused } = await tooltipIn(page);
    assert.deepEqual(
      { words, focused },
      { words: "words", focused: "textarea" },
    );
  });
  await page.keyboard.type("!");
  assert.equal((await tooltipIn(page)).words, "words!");
}

test("tooltip: The page draws itself anew", async () => {
  const page = await openAndPick(partInTheMiddle);
  await page.keyboard.type("words");
  await page.evaluate(() => {
    document.documentElement.replaceChildren(document.head, document.body);
  });
  await assertThatTheTooltipIsBack(page);
});

test("tooltip: The dialog around the part closes", async () => {
  const page = await openTheDialogAndPick();
  await page.evaluate("dialog.close()");
  await assertThatTheTooltipIsBack(page);
});

const partsOfTheTooltip = [".tooltip", "label", "textarea", "button", "p"];

async function lookOfTheTooltip(html: string, policy?: string) {
  const page = await running.open(
    html,
    policy === undefined ? {} : { "content-security-policy": policy },
  );
  await pressTheActionIn(page, running.extension);
  await page.mouse.click(300, 300);
  const { width, height, field, button } = await tooltipIn(page);
  const styles = await Promise.all(
    partsOfTheTooltip.map((part) => styleIn(page, part)),
  );
  return {
    sizes: [width, height, field.width, field.height, button.width],
    styles: styles.map((style) =>
      [
        "font-family",
        "font-size",
        "font-weight",
        "line-height",
        "color",
        "background-color",
        "margin-top",
        "padding-top",
        "visibility",
        "display",
        "letter-spacing",
        "text-align",
      ].map((name) => style[name]),
    ),
  };
}

test("tooltip: A page with rules for every element", async () => {
  const hostile =
    "* { font: 30px/3 monospace !important; color: red !important; margin: 20px !important; visibility: hidden !important; display: none !important; letter-spacing: 9px !important; text-align: right !important } html, body { display: block !important; visibility: visible !important; margin: 0 !important; height: 100% }";
  assert.deepEqual(
    await lookOfTheTooltip(pageOf("", hostile)),
    await lookOfTheTooltip("<!doctype html><title>page</title>"),
  );
});

test("tooltip: A page that allows no styles", async () => {
  const html = "<!doctype html><title>page</title>";
  assert.deepEqual(
    await lookOfTheTooltip(html, "default-src 'none'"),
    await lookOfTheTooltip(html),
  );
});

test("tooltip: The look of the page", async () => {
  const page = await running.open(
    pageOf(
      `<h1>heading</h1><p id="part">part</p>${link}<button>button</button>`,
      "* + p { color: green } :last-child { color: blue }",
    ),
  );
  const lookOfThePage = () =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll('*:not([popover="manual"])'),
        (each) => {
          const { x, y, width, height } = each.getBoundingClientRect();
          const style = getComputedStyle(each);
          return {
            box: [x, y, width, height],
            style: Array.from(style, (name) => style.getPropertyValue(name)),
          };
        },
      ),
    );
  await page.mouse.move(500, 700);
  const lookWithoutPebble = await lookOfThePage();
  await pressTheActionIn(page, running.extension);
  await click(page, "#part");
  await page.mouse.move(500, 700);
  await assertPicked(page, "#part");
  assert.deepEqual(await lookOfThePage(), lookWithoutPebble);
});

const modes = ["light", "dark"] as const;

async function colorsOf(page: Page, selector: string) {
  const { color, "background-color": background } = await styleIn(
    page,
    selector,
  );
  assert.ok(color !== undefined && background !== undefined);
  return { color, background };
}

test("tooltip: Light and dark", async () => {
  const page = await running.open(twoParts);
  await pressTheActionIn(page, running.extension);
  const assertInEachMode = async (surface: string, texts: string[]) => {
    for (const mode of modes) {
      await page.emulateMediaFeatures([
        { name: "prefers-color-scheme", value: mode },
      ]);
      const { background } = await colorsOf(page, surface);
      assert.equal(isLight(background), mode === "light");
      for (const text of texts) {
        const { color } = await colorsOf(page, text);
        const contrast = contrastOf(color, background);
        assert.ok(contrast >= 4.5, `${mode} ${text}: ${contrast}`);
      }
      const button = await colorsOf(page, "button");
      assert.ok(contrastOf(button.color, button.background) >= 4.5);
    }
  };
  await assertInEachMode(".hint", [".hint"]);
  await click(page, "#part");
  await pressSend(page);
  await assertInEachMode(".tooltip", ["label", "textarea", "p"]);
});

test("tooltip: From the field to the button", async () => {
  for (const mode of modes) {
    const page = await openAndPick(twoParts);
    await page.emulateMediaFeatures([
      { name: "prefers-color-scheme", value: mode },
    ]);
    const { background } = await colorsOf(page, ".tooltip");
    const lineAround = async (selector: string) => {
      const style = await styleIn(page, selector);
      const color = style["outline-color"];
      return style["outline-style"] === "solid" && color !== undefined
        ? contrastOf(color, background)
        : 0;
    };
    assert.ok((await lineAround("textarea")) >= 3);
    assert.equal(await lineAround("button"), 0);
    await page.keyboard.press("Tab");
    assert.equal(await lineAround("textarea"), 0);
    assert.ok((await lineAround("button")) >= 3);
  }
});

test("tooltip: Words are sent", async () => {
  const page = await openAndPick(twoParts);
  const requests = new Array<string>();
  page.on("request", (request) => requests.push(request.url()));
  const target = running.browser
    .targets()
    .find((each) => each.type() === TargetType.SERVICE_WORKER);
  assert.ok(target, "the service worker does not run");
  const session = await target.createCDPSession();
  await session.send("Network.enable");
  session.on("Network.requestWillBeSent", ({ request }) =>
    requests.push(request.url),
  );
  await page.keyboard.type("words");
  await pressSend(page);
  await untilTold(page, { words: "words", sentence: withoutAServer });
  assert.ok(await page.$('::-p-aria([role="status"])'));
  assert.deepEqual(requests, []);
});

async function boxesOfTheRow(page: Page, sentence: string, act: string) {
  const dialog = await page.$('::-p-aria([role="dialog"])');
  assert.ok(dialog, "no tooltip is shown");
  return dialog.evaluate(
    (element, texts) => {
      const row = element.querySelector(".sending");
      if (row === null) throw new Error("the tooltip has no row of sending");
      for (const [index, place] of [...row.children].entries())
        place.textContent = texts[index] ?? "";
      const letters = Array.from(row.children, (place) => {
        const range = document.createRange();
        range.selectNodeContents(place);
        return range;
      });
      const [around, ...inside] = [row, ...row.children, ...letters].map(
        (measured) => {
          const { x, y, width, height } = measured.getBoundingClientRect();
          return { x, y, width, height };
        },
      );
      const [, button, lettersOfTheSentence, lettersOfTheButton] = inside;
      return { row: around, button, lettersOfTheSentence, lettersOfTheButton };
    },
    [sentence, act],
  );
}

function assertInside(inner: Box | undefined, outer: Box, named: string) {
  assert.ok(
    inner !== undefined &&
      inner.x >= outer.x &&
      inner.y >= outer.y &&
      inner.x + inner.width <= outer.x + outer.width &&
      inner.y + inner.height <= outer.y + outer.height,
    `${named}: ${JSON.stringify({ inner, outer })}`,
  );
}

test("tooltip: Every sentence beside every button", async () => {
  const page = await openAndPick(partInTheMiddle);
  for (const width of [1000, 320]) {
    await page.setViewport({ width, height: 800 });
    for (const act of Object.values(wordsOfPebble.acts))
      for (const sentence of Object.values(wordsOfPebble.sentences)) {
        const boxes = await boxesOfTheRow(page, sentence, act);
        const { row, button } = boxes;
        assert.ok(row && button);
        const besideTheButton = { ...row, width: button.x - row.x };
        assertInside(boxes.lettersOfTheSentence, besideTheButton, sentence);
        assertInside(boxes.lettersOfTheButton, button, act);
      }
  }
});

test("tooltip: Another part after a text of the server", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  try {
    const nothingTold = { sentence: "", text: "", act: "보내기" };
    server.answers(answering({ kind: "changed", text: "text" }));
    const first = await openAndSend(running);
    await untilTold(first, { text: "text", act: "새로고침" });
    await click(first, "#other");
    assert.partialDeepStrictEqual(await toldIn(first), nothingTold);

    server.answers(
      answering({ kind: "signed-out", signIn: `${server.address}/login` }),
    );
    const second = await openAndSend(running);
    await untilTold(second, { act: "로그인" });
    await click(second, "#other");
    assert.partialDeepStrictEqual(await toldIn(second), nothingTold);
    await pressTheButton(second);
    await untilReceived(server, 3);
    const { words, part } = server.sendings()[2] ?? {};
    assert.deepEqual([words, part?.attributes.id], ["words", "other"]);
  } finally {
    await disconnect(running);
  }
});

test("tooltip: An empty field and a field of spaces", async () => {
  const page = await openAndPick(twoParts);
  await pressSend(page);
  assert.equal((await tooltipIn(page)).sentence, withoutWords);
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  assert.equal((await tooltipIn(page)).sentence, "");
  await pressSend(page);
  assert.equal((await tooltipIn(page)).sentence, withoutWords);
  assert.ok(await page.$('::-p-aria([role="status"])'));
  await page.keyboard.type("a");
  assert.equal((await tooltipIn(page)).words, " \na");
});

test("tooltip: The sentence comes", async () => {
  const page = await openAndPick(partInTheMiddle);
  for (const width of [1000, 320]) {
    await page.setViewport({ width, height: 800 });
    const { x, y } = middleOf((await tooltipIn(page)).field);
    await page.mouse.click(x, y);
    await page.keyboard.type("a");
    const without = await tooltipIn(page);
    assert.equal(without.sentence, "");
    await pressSend(page);
    await untilTold(page, { sentence: withoutAServer });
    assert.deepEqual(await tooltipIn(page), {
      ...without,
      sentence: withoutAServer,
      focused: "button",
    });
  }
});

test("tooltip: The words change", async () => {
  const page = await openAndPick(twoParts);
  await pressSend(page);
  assert.equal((await tooltipIn(page)).sentence, withoutWords);
  await page.keyboard.type("a");
  assert.equal((await tooltipIn(page)).sentence, "");
});

test("tooltip: Another part is picked", async () => {
  const page = await openAndPick(
    pageOf(
      '<p id="part">part</p><p id="other" style="margin-top: 400px">other</p>',
    ),
  );
  await pressSend(page);
  assert.equal((await tooltipIn(page)).sentence, withoutWords);
  await click(page, "#other");
  await assertPicked(page, "#other");
  assert.equal((await tooltipIn(page)).sentence, "");
});

test("tooltip: A part is picked after the pick ended", async () => {
  const page = await openAndPick(twoParts);
  await pressSend(page);
  assert.equal((await tooltipIn(page)).sentence, withoutWords);
  await page.keyboard.press("Escape");
  await click(page, "#part");
  await assertPicked(page, "#part");
  assert.equal((await tooltipIn(page)).sentence, "");
});
