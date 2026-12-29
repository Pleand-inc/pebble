import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import type { Box } from "pebble/src/boxes";
import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { openTheChat, sendInTheChat } from "pebble/test/chat-of-pebble";
import {
  black,
  change,
  changing,
  connectTo,
  draft,
  look,
  move,
  openTheShop,
  openWithADraft,
  openWithTheAccess,
  placeAt,
  red,
  redPart,
  remove,
  talk,
  turn,
  turnOnWithTheDraft,
  wordsSentTo,
  wordsWithADraft,
} from "pebble/test/draft-of-a-server";
import {
  assertPicked,
  boxIn,
  click,
  pageOf,
  pressInPebble,
  pressTheButton,
  shownIn,
} from "pebble/test/pebble-in-a-page";
import {
  toldIn,
  untilReceived,
  untilTheHintSays,
  untilTold,
  writeInTheField,
} from "pebble/test/sending-in-a-page";
import {
  answering,
  dropping,
  heldBack,
  working,
} from "pebble/test/server-for-pebble";
import type { Reply } from "pebble/test/server-for-pebble";
import {
  looksOf,
  pressThePin,
  toolsIn,
  untilItIs,
  untilItLooks,
  untilThePageShows,
  untilThePinsAre,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

beforeEach(() => running.closeThePagesOfTheShops());

after(() => running.close());

const blue = "rgb(0, 0, 200)";
const pin = "문단: words";
const came = "보낸 결과가 나왔어요";

const twoPartsApart = pageOf(
  '<p id="part">part</p><p id="other">other</p><div style="height: 3000px"></div>',
  "p { position: absolute; top: 60px; margin: 0; width: 200px; height: 80px } #part { left: 40px } #other { left: 640px }",
);

async function sendAbout(page: Page, selector: string, words: string) {
  await page.bringToFront();
  await click(page, selector);
  await page.keyboard.type(words);
  await pressTheButton(page);
}

function keepingEachTalk(looks: Record<string, unknown[]> = {}) {
  const talks = new Map<string, ReturnType<typeof talk>>();
  const changes = new Array<ReturnType<typeof change>>();
  return ((response, { body }) => {
    const { conversation, words, place } = wordsWithADraft.parse(body);
    const earlier = talks.get(conversation)?.turns ?? [];
    const turns = [...earlier, turn(words, { text: `to ${words}` })];
    talks.set(conversation, talk({ conversation, place, turns }));
    changes.push(change(looks[words] ?? []));
    const kept = draft([...changes], {
      revision: changes.length + 1,
      talks: [...talks.values()],
    });
    changing(kept, { text: `to ${words}` })(response);
  }) satisfies Reply;
}

function corner({ x, y, height }: Box) {
  return { x: Math.round(x), y: Math.round(y + height) };
}

async function assertThePinAt(
  page: Page,
  selector: string,
  share: Pick<Box, "x" | "y">,
) {
  const { pins } = await toolsIn(page);
  const box = await boxIn(page, selector);
  assert.equal(pins.length, 1);
  assert.ok(pins[0]);
  assert.deepEqual(corner(pins[0].box), {
    x: Math.round(box.x + share.x * box.width),
    y: Math.round(box.y + share.y * box.height),
  });
}

test("pins: A pin for each talk", async () => {
  const settled = talk({ settled: true, turns: [turn("settled")] });
  using shop = await openWithADraft(
    running,
    draft([], { talks: [settled] }),
    twoPartsApart,
  );
  const { server, page } = shop;
  server.answers(keepingEachTalk());
  await sendAbout(page, "#part", "one");
  await untilTold(page, { text: "to one" });
  await sendAbout(page, "#other", "two");
  await untilTold(page, { text: "to two" });
  await page.keyboard.press("Escape");
  await sendInTheChat(await openTheChat(running, page), "three");
  await untilReceived(server, 3);
  await untilThePinsAre(page, ["문단: one", "문단: two"]);
  const { x, y } = await boxIn(page, "#part");
  await page.mouse.click(x + 5, y + 5);
  await assertPicked(page, "#part");
});

test("pins: Three talks at one point", async () => {
  const talks = ["one", "two", "three"].map((words) =>
    talk({ turns: [turn(words)] }),
  );
  using shop = await openWithADraft(
    running,
    draft([], { talks }),
    twoPartsApart,
  );
  const { page } = shop;
  const { pins } = await toolsIn(page);
  assert.equal(pins.length, 3);
  for (const [index, one] of pins.entries())
    for (const other of pins.slice(index + 1))
      assert.ok(
        Math.abs(one.box.x - other.box.x) >= one.box.width ||
          Math.abs(one.box.y - other.box.y) >= one.box.height,
      );
  for (const words of ["one", "two", "three"]) {
    await pressThePin(page, `문단: ${words}`);
    assert.deepEqual((await toolsIn(page)).turns, [[words]]);
    await page.keyboard.press("Escape");
  }
});

test("pins: Pins of other pages", async () => {
  const server = await connectTo(
    running,
    draft([], {
      talks: [talk({ page: "http://localhost/shop?category=3" })],
    }),
  );
  using _ = server;
  for (const [query, count] of [
    ["?category=3", 1],
    ["?sort=new&category=3", 1],
    ["?category=4", 0],
  ] as const) {
    const page = await openTheShop(running, twoPartsApart, query);
    await turnOnWithTheDraft(running, page, server);
    assert.equal((await toolsIn(page)).pins.length, count, query);
  }
  const page = await running.browser.newPage();
  await page.goto(`${running.addressOf(twoPartsApart)}?category=3`);
  await turnOnWithTheDraft(running, page, server);
  assert.equal((await toolsIn(page)).pins.length, 0);
});

test("pins: The part moves", async () => {
  const share = { x: 0.25, y: 0.5 };
  const talks = [talk({ place: placeAt("#part", share) })];
  using shop = await openWithADraft(
    running,
    draft([], { talks }),
    pageOf(
      '<div id="top" style="height: 200px"></div><p id="part">part</p><p id="other">other</p><div id="foot" style="height: 3000px"></div>',
      "p { margin: 0; width: 400px; height: 80px }",
    ),
  );
  const { server, page } = shop;
  await assertThePinAt(page, "#part", share);
  await page.evaluate(() => scrollTo(0, 100));
  await assertThePinAt(page, "#part", share);
  await page.evaluate(() => {
    const part = document.querySelector("#part");
    if (!(part instanceof HTMLElement)) return;
    part.style.width = "600px";
    part.style.marginLeft = "30px";
  });
  await assertThePinAt(page, "#part", share);
  server.answers(
    changing(
      draft(
        [
          change([
            look("#part", { height: "120px" }),
            move("#part", "body", "#foot"),
          ]),
        ],
        { revision: 2, talks },
      ),
    ),
  );
  await sendAbout(page, "#other", "more");
  await untilItLooks(page, "#part", { height: "120px" });
  await page.keyboard.press("Escape");
  await assertThePinAt(page, "#part", share);
});

test("pins: A part that the page took out", async () => {
  using shop = await openWithADraft(
    running,
    draft([], { talks: [talk()] }),
    twoPartsApart,
  );
  const { page } = shop;
  await untilThePinsAre(page, [pin]);
  await page.evaluate("var taken = part; part.remove()");
  await untilThePinsAre(page, []);
  await page.evaluate("document.body.prepend(taken)");
  await untilThePinsAre(page, [pin]);
  await page.evaluate("taken.style.display = 'none'");
  await untilThePinsAre(page, []);
  await page.evaluate("taken.style.display = ''");
  await untilThePinsAre(page, [pin]);
  await assertThePinAt(page, "#part", { x: 0.5, y: 0.5 });
});

test("pins: A part that the draft took out", async () => {
  const talks = [
    talk({ turns: [turn("first")] }),
    talk({ place: placeAt("#last"), turns: [turn("last")] }),
  ];
  using shop = await openWithADraft(
    running,
    draft([change([remove("#part"), remove("#last")])], { talks }),
    pageOf(
      '<div style="height: 100px"></div><p id="part">part</p><p id="next">next</p><section id="section"><p>one</p><p id="last">last</p></section>',
      "p { margin: 0; height: 80px } section { margin-top: 100px }",
    ),
  );
  const { page } = shop;
  await untilThePinsAre(page, ["문단: first", "문단: last"]);
  const { pins } = await toolsIn(page);
  for (const [index, selector] of ["#next", "#section"].entries()) {
    const { x, y } = await boxIn(page, selector);
    assert.ok(pins[index]);
    assert.deepEqual(corner(pins[index].box), { x, y });
  }
  for (const words of ["first", "last"]) {
    await pressThePin(page, `문단: ${words}`);
    assert.deepEqual((await toolsIn(page)).turns, [[words]]);
    await page.keyboard.press("Escape");
  }
});

test("pins: More words in a talk", async () => {
  const kept = talk({
    place: placeAt("#part", { x: 0.25, y: 0.75 }),
    turns: [
      turn("one", { text: "<b>to one</b>", by: "나" }),
      turn("two", { text: "to two" }),
    ],
  });
  using shop = await openWithADraft(
    running,
    draft([], { talks: [kept] }),
    twoPartsApart,
  );
  const { server, page } = shop;
  server.answers(answering({ kind: "said", text: "to three" }));
  await pressThePin(page, "문단: one");
  await assertPicked(page, "#part");
  assert.deepEqual((await toolsIn(page)).turns, [
    ["나", "one", "<b>to one</b>"],
    ["two", "to two"],
  ]);
  assert.equal((await toldIn(page)).words, "");
  await page.keyboard.type("three");
  await pressTheButton(page);
  await untilTold(page, { text: "to three" });
  const [sent] = wordsSentTo(server);
  assert.partialDeepStrictEqual(sent, {
    conversation: kept.conversation,
    words: "three",
    part: { text: "part" },
  });
  assert.deepEqual(sent?.place?.at, { x: 0.25, y: 0.75 });
});

test("pins: A pin while words stand in the tooltip", async () => {
  using shop = await openWithADraft(
    running,
    draft([], { talks: [talk()] }),
    twoPartsApart,
  );
  const { page } = shop;
  await click(page, "#other");
  await page.keyboard.type("not sent");
  await pressThePin(page, pin);
  await assertPicked(page, "#part");
  assert.deepEqual((await toolsIn(page)).turns, [["words"]]);
  assert.equal((await toldIn(page)).words, "not sent");
});

test("pins: Two parts, and more words about the second", async () => {
  using shop = await openWithADraft(running, draft(), twoPartsApart);
  const { server, page } = shop;
  server.answers(keepingEachTalk());
  await sendAbout(page, "#part", "one");
  await untilTold(page, { text: "to one" });
  await sendAbout(page, "#other", "two");
  await untilTold(page, { text: "to two" });
  await writeInTheField(page, "three");
  await pressTheButton(page);
  await untilTold(page, { text: "to three" });
  const [first, second, third] = wordsSentTo(server);
  assert.ok(first && second && third);
  assert.notEqual(first.conversation, second.conversation);
  assert.equal(second.conversation, third.conversation);
});

test("pins: Two works at once", async () => {
  using shop = await openWithADraft(running, draft(), twoPartsApart);
  const { server, page } = shop;
  const [first, second] = [heldBack(), heldBack()];
  const reply = keepingEachTalk({
    one: [redPart],
    two: [look("#other", { color: blue })],
  });
  server.answers(first.until(reply), second.until(reply));
  await sendAbout(page, "#part", "one");
  await untilReceived(server, 1);
  await sendAbout(page, "#other", "two");
  await untilReceived(server, 2);
  second.letGo();
  await untilTold(page, { text: "to two", words: "" });
  first.letGo();
  await untilItLooks(page, "#part", { color: red });
  await untilItLooks(page, "#other", { color: blue });
  assert.equal((await toldIn(page)).text, "to two");
});

test("pins: Another talk while the server works", async () => {
  using shop = await openWithADraft(
    running,
    draft([], { talks: [talk({ place: placeAt("#other") })] }),
    twoPartsApart,
  );
  const { server, page } = shop;
  server.answers(working);
  await sendAbout(page, "#part", "one");
  await untilTold(page, { act: "그만 기다리기" });
  await pressThePin(page, pin);
  await untilTold(page, { act: "보내기", words: "" });
  await page.keyboard.type("two");
  await pressTheButton(page);
  await untilTold(page, { act: "그만 기다리기" });
  await page.keyboard.press("Escape");
  const { length } = server.received;
  await untilReceived(server, length + 4);
  const asked = new Set(
    server.received.slice(length).map(({ path }) => path.split("/").at(-1)),
  );
  assert.deepEqual(asked, new Set(wordsSentTo(server).map(({ id }) => id)));
  const looks = [redPart, look("#other", { color: blue })];
  let revision = 1;
  server.answers((response) => {
    revision += 1;
    changing(draft([change(looks.slice(0, revision - 1))], { revision }))(
      response,
    );
  });
  await untilItLooks(page, "#part", { color: red });
  await untilItLooks(page, "#other", { color: blue });
});

test("pins: An answer after the pick ended", async () => {
  using shop = await openWithTheAccess(running, draft(), twoPartsApart);
  const { server, page } = shop;
  const { letGo, until } = heldBack();
  server.answers(until(keepingEachTalk()));
  await sendAbout(page, "#part", "one");
  await page.keyboard.press("Escape");
  await untilThePageShows(page, {
    pins: [{ name: "고른 부분: one, 작업 중", state: "working" }],
  });
  letGo();
  await untilThePageShows(page, {
    pins: [{ name: "문단: one, 새 답", state: "new" }],
    hint: came,
    acts: ["보기"],
  });
  await pressInPebble(page, "보기");
  await untilTold(page, { text: "to one" });
  await page.keyboard.press("Escape");
  await untilThePageShows(page, {
    pins: [{ name: "문단: one", state: "usual" }],
    hint: "바꿀 곳을 눌러 주세요",
    acts: [],
  });
});

test("pins: Words that did not arrive after the tooltip went on", async () => {
  using shop = await openWithTheAccess(running, draft(), twoPartsApart);
  const { server, page } = shop;
  const { letGo, until } = heldBack();
  server.answers(until(dropping));
  await sendAbout(page, "#part", "one");
  await page.keyboard.press("Escape");
  letGo();
  await untilTheHintSays(page, came);
  await pressInPebble(page, "보기");
  await assertPicked(page, "#part");
  await untilTold(page, {
    sentence: "서버에 닿지 못했어요. 잠시 뒤에 다시 보내 주세요",
    words: "one",
    act: "보내기",
  });
});

test("pins: A load while the server works on a talk", async () => {
  using shop = await openWithTheAccess(running, draft(), twoPartsApart);
  const { server, page } = shop;
  server.answers(working);
  await sendAbout(page, "#part", "one");
  await untilTold(page, { act: "그만 기다리기" });
  await page.reload();
  await untilThePageShows(page, {
    pins: [{ name: "고른 부분: one, 작업 중", state: "working" }],
  });
  assert.equal(await looksOf(page, "#part", "color"), black);
  const [sent] = wordsSentTo(server);
  const kept = talk({ conversation: sent?.conversation, turns: [turn("one")] });
  server.answers(
    changing(draft([change([redPart])], { revision: 2, talks: [kept] })),
  );
  await untilItLooks(page, "#part", { color: red });
  await untilThePageShows(page, {
    pins: [{ name: "문단: one, 새 답", state: "new" }],
  });
});

test("pins: A talk is settled", async () => {
  const kept = talk();
  using shop = await openWithADraft(
    running,
    draft([change([redPart])], { talks: [kept] }),
    twoPartsApart,
  );
  const { server, page } = shop;
  server.answersAboutTheDraft(
    answering({
      kind: "kept",
      kept: draft([change([redPart])], {
        revision: 2,
        talks: [{ ...kept, settled: true }],
      }),
    }),
  );
  await pressThePin(page, pin);
  await pressInPebble(page, "해결");
  await untilThePinsAre(page, []);
  await untilItIs(
    async () => (await shownIn(page))?.tooltip === null,
    "the tooltip stands",
  );
  await untilItLooks(page, "#part", { color: red });
  assert.partialDeepStrictEqual(server.receivedAboutTheDraft.at(-1), {
    path: "/pebble/v1/talks/settle",
    body: { page: page.url(), conversation: kept.conversation },
  });
});

test("pins: A part without a talk", async () => {
  using shop = await openWithADraft(
    running,
    draft([], { talks: [talk()] }),
    twoPartsApart,
  );
  const { page } = shop;
  await click(page, "#other");
  await pause(200);
  assert.deepEqual((await toolsIn(page)).settling, []);
  await pressThePin(page, pin);
  assert.deepEqual((await toolsIn(page)).settling, ["해결"]);
});
