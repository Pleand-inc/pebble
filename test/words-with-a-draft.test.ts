import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import { plain } from "code-checks/values/kind";
import { howMany, numberOfAProduct, pixels } from "pebble/src/numbers";
import type { HowMany, NumberOfAProduct, Pixels } from "pebble/src/numbers";
import {
  startABrowserWithPebble,
  whole,
} from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  openTheChat,
  sendInTheChat,
  untilTheChatTells,
} from "pebble/test/chat-of-pebble";
import {
  black,
  change,
  connectTo,
  draft,
  image,
  keeping,
  listOfProducts,
  look,
  move,
  openTheShop,
  openWithADraft,
  red,
  redPart,
  talk,
  text,
  turnOnWithTheDraft,
  usualPage,
  wordsSentTo,
} from "pebble/test/draft-of-a-server";
import { examplesOf, fieldsOf } from "pebble/test/examples-of-the-document";
import { connect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  boxIn,
  click,
  pageOf,
  pressInPebble,
  pressTheActionIn,
  pressTheButton,
} from "pebble/test/pebble-in-a-page";
import {
  twoParts,
  untilReceived,
  untilTold,
} from "pebble/test/sending-in-a-page";
import {
  answering,
  sendingOnTo,
  startAServer,
  writing,
} from "pebble/test/server-for-pebble";
import {
  looksOf,
  openTheList,
  pressThePin,
  toolsIn,
  untilItIs,
  untilItLooks,
  untilItReads,
  untilTheListShows,
  untilThePinsAre,
  usualTools,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";
import { z } from "zod";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

beforeEach(() => running.closeThePagesOfTheShops());

after(() => running.close());

const answered = answering({ kind: "said", text: "text" });

const whatIsSeen = z.object({
  title: z.string(),
  width: z.custom<Pixels>(pixels.is),
  elements: z.array(
    z.object({
      selector: z.string(),
      text: z.string(),
      looks: z.record(z.string(), z.string()),
      alike: z.record(z.string(), z.custom<HowMany>(howMany.is)),
    }),
  ),
  texts: z.array(
    z.object({ selector: z.string(), text: z.string(), original: z.string() }),
  ),
  images: z.array(z.object({ address: z.string(), original: z.string() })),
  products: z.array(
    z.looseObject({
      number: z.custom<NumberOfAProduct>(numberOfAProduct.is),
    }),
  ),
  values: z.array(
    z.object({
      property: z.string(),
      value: z.string(),
      count: z.custom<HowMany>(howMany.is),
    }),
  ),
});

function readWhatIsSeen(written: unknown) {
  return whatIsSeen.parse(written);
}

async function sendAt(page: Page, words = "words") {
  await page.keyboard.type(words);
  await pressTheButton(page);
  await untilTold(page, { text: "text" });
}

async function sendAbout(page: Page, selector: string, words?: string) {
  await page.bringToFront();
  await click(page, selector);
  await assertPicked(page, selector);
  await sendAt(page, words);
}

test("protocol: The examples of a draft", async () => {
  const [first, second] = examplesOf("draft", "");
  assert.ok(first && second);
  const server = await connectTo(running, draft());
  using _ = server;
  server.answersAboutTheDraft(answering(first));
  server.answers(answered);
  running.putAt(
    "/list",
    whole(
      pageOf(
        `<div id="moved">moved</div><p id="gone">gone</p><section class="top"><h1 id="title">Cups</h1><img id="picture" src="/cup.png" alt=""></section><div id="list"><i id="first">first</i></div>${listOfProducts("products")}`,
      ),
    ),
  );
  const page = await running.browser.newPage();
  await page.setViewport({ width: 500, height: 800 });
  await page.goto(`${running.shop}/list?category=3`);
  await turnOnWithTheDraft(running, page, server);
  await untilItReads(page, "#title", "컵");
  await untilItReads(page, "#anchorBoxId_12 .name a", "상품명 : 파란 컵");
  await untilItLooks(page, ".top", { "padding-left": "8px" });
  assert.deepEqual(
    await page.evaluate(() => ({
      picture: document.querySelector("#picture")?.getAttribute("src"),
      first: document.querySelector("#list")?.firstElementChild?.id,
      holdsTheGone: document.querySelector("#gone") !== null,
    })),
    { picture: "/cups.png", first: "moved", holdsTheGone: false },
  );

  await sendAbout(page, "#title");
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{}, { text: "text" }]);
  assert.deepEqual(
    wordsSentTo(server).map(fieldsOf),
    examplesOf("request-with-a-draft", "").map(fieldsOf),
  );

  const [pin] = (await toolsIn(page)).pins;
  assert.ok(pin?.name);
  await page.keyboard.press("Escape");
  await pressThePin(page, pin.name);
  await pressInPebble(page, "해결");
  server.answersAboutTheDraft(answering(second));
  await pressInPebble(page, "되돌리기");
  await openTheList(page);
  await untilTheListShows(page, {
    steps: [
      ["바뀐 파일을 읽어요", "했어요"],
      ["쇼핑몰에 반영해요", "하는 중"],
      ["반영된 것을 확인해요", "기다리는 중"],
    ],
  });
  const bodiesAt = (path: string) =>
    server.receivedAboutTheDraft
      .filter((each) => each.path === path)
      .map(({ body }) => fieldsOf(body))
      .slice(0, 1);
  for (const [path, kind] of [
    ["/pebble/v1/kept", "kept"],
    ["/pebble/v1/changes/undo", "undo"],
    ["/pebble/v1/talks/settle", "settle"],
  ] as const)
    assert.deepEqual(bodiesAt(path), examplesOf(kind, "").map(fieldsOf), path);
});

test("protocol: The parts and the chat with a draft", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  server.answers(answered);
  await sendAbout(page, "#part");
  await sendAbout(page, "#other");
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "one");
  await untilReceived(server, 3);
  await sendInTheChat(chat, "two");
  await untilReceived(server, 4);
  const values = wordsSentTo(server).map(({ conversation }) => conversation);
  const [ofThePart, ofTheOther, ofTheChat] = values;
  assert.deepEqual(values, [ofThePart, ofTheOther, ofTheChat, ofTheChat]);
  assert.equal(new Set(values).size, 3);
});

test("protocol: Words about a part that the draft changed", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([
        look(".name", { color: red }),
        text("#part", "Cups", "컵"),
        image("#picture", "/cup.png", "/cups.png"),
      ]),
    ]),
    pageOf(
      '<div id="box"><p class="name" id="part">Cups</p><p class="name">Plates</p><img id="picture" src="/cup.png" alt=""></div><p class="name">Forks</p>',
      "#box { height: 400px } p { margin: 0 } img { width: 40px; height: 40px }",
    ),
  );
  const { server, page } = shop;
  server.answers(answered);
  await sendAbout(page, "#box");
  const [sent] = wordsSentTo(server);
  const seen = readWhatIsSeen(sent?.seen);
  assert.partialDeepStrictEqual(seen, {
    title: "page",
    width: 1_000,
    texts: [
      { text: "컵", original: "Cups" },
      { text: "Plates", original: "Plates" },
    ],
    images: [{ address: "/cups.png", original: "/cup.png" }],
  });
  const part = seen.elements.find(({ selector }) => selector === "#part");
  assert.equal(part?.looks.color, red);
  assert.equal(part?.alike[".name"], 3);
  assert.equal(JSON.stringify(sent).includes("의견 남기기"), false);
  assert.equal(JSON.stringify(sent).includes("popover"), false);
});

test("protocol: Words about the page as a whole", async () => {
  using shop = await openWithADraft(
    running,
    draft(),
    pageOf(
      `<main id="main"><h1>Cups</h1><img src="/cup.png" alt="">${listOfProducts("list")}</main>`,
      "img { width: 40px; height: 40px }",
    ),
  );
  const { server, page } = shop;
  server.answers(answered);
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "on");
  await untilTheChatTells(chat, [{ text: "text" }]);
  await pressTheActionIn(page, running.extension);
  await sendInTheChat(chat, "off");
  await untilTheChatTells(chat, [{}, { text: "text" }]);
  const sent = wordsSentTo(server);
  assert.deepEqual(
    sent.map(({ words }) => words),
    ["on", "off"],
  );
  for (const { seen: written } of sent) {
    const seen = readWhatIsSeen(written);
    assert.partialDeepStrictEqual(seen, {
      title: "page",
      width: 1_000,
      texts: [{ text: "Cups", original: "Cups" }],
      products: [
        { number: 12, name: "컵", price: 10_000, isInTheChoice: false },
        { number: 13, name: "접시", price: 10_000, isInTheChoice: false },
      ],
    });
    assert.equal(seen.images[0]?.address, "/cup.png");
    assert.ok(seen.elements.some(({ selector }) => selector === "#main"));
    const color = seen.values.find(
      ({ property, value }) => property === "color" && value === black,
    );
    assert.ok(color && plain(color.count) > 5);
  }
  assert.deepEqual(sent[0]?.seen, sent[1]?.seen);
});

test("protocol: Words about a product in a list", async () => {
  using shop = await openWithADraft(
    running,
    draft(),
    pageOf(listOfProducts("list")),
  );
  const { server, page } = shop;
  server.answers(answered);
  await sendAbout(page, "#anchorBoxId_12 .name a span:last-child");
  assert.deepEqual(readWhatIsSeen(wordsSentTo(server)[0]?.seen).products, [
    { number: 12, name: "컵", price: 10_000, isInTheChoice: true },
  ]);
});

test("protocol: What is hidden and what is typed", async () => {
  using shop = await openWithADraft(
    running,
    draft(),
    pageOf(
      '<div id="box"><p>seen</p><p style="display: none">hidden</p><img src="/hidden.png" alt="" style="visibility: hidden"><input id="one"><input id="two" type="password"><textarea id="three"></textarea></div>',
      "#box { height: 500px } img { width: 40px; height: 40px }",
      'document.addEventListener("input", ({ target }) => { target.setAttribute("value", target.value); });',
    ),
  );
  const { server, page } = shop;
  server.answers(answered);
  await pressInPebble(page, "의견 남기기");
  for (const field of ["#one", "#two", "#three"])
    await page.type(field, "typed");
  assert.equal(
    await page.$eval("#two", (field) => field.getAttribute("value")),
    "typed",
  );
  await pressInPebble(page, "의견 남기기");
  await sendAbout(page, "#box");
  const seen = JSON.stringify(wordsSentTo(server)[0]?.seen);
  assert.ok(seen.includes("seen"));
  assert.equal(seen.includes("hidden"), false);
  assert.equal(seen.includes("typed"), false);
});

test("protocol: A server of before", async () => {
  for (const reply of [
    writing("<!doctype html><p>page</p>"),
    answering({ kind: "elsewhere" }),
  ]) {
    using server = await startAServer();
    server.answersAboutTheDraft(reply);
    server.answers(answered);
    await connect(running, server.address);
    const page = await openTheShop(running, twoParts);
    await turnOnWithTheDraft(running, page, server);
    await sendAbout(page, "#part");
    await sendInTheChat(await openTheChat(running, page), "words");
    await untilReceived(server, 2);
    const [ofThePart, ofTheChat] = server.bodiesOfTheSendings();
    assert.equal(ofThePart?.part?.text, "part");
    assert.equal(ofTheChat?.words, "words");
  }
});

test("protocol: A press at a quarter of the part", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([move("#main > section:nth-child(3)", "#main", "#one")])]),
    pageOf(
      '<main id="main"><section id="one">one</section><section>two</section><section>three</section></main><a href="/elsewhere">link</a>',
      "section { height: 160px }",
    ),
  );
  const { server, page } = shop;
  server.answers(answered);
  const moved = await boxIn(page, "main > :first-child");
  await page.mouse.click(
    moved.x + moved.width * 0.25,
    moved.y + moved.height * 0.75,
  );
  await assertPicked(page, "main > :first-child");
  await sendAt(page);
  await page.keyboard.press("Escape");
  await page.focus("a");
  await page.keyboard.press("Enter");
  await assertPicked(page, "a");
  await sendAt(page);
  const [first, second] = wordsSentTo(server);
  assert.deepEqual(first?.place?.at, { x: 0.25, y: 0.75 });
  assert.deepEqual(second?.place?.at, { x: 0.5, y: 0.5 });
  await pressTheActionIn(page, running.extension);
  for (const [sent, written] of [
    [first, "three"],
    [second, "link"],
  ] as const)
    assert.deepEqual(
      await page.$$eval(sent?.place?.selector ?? "", (found) =>
        found.map(({ textContent }) => textContent),
      ),
      [written],
    );
});

test("protocol: A page that is larger than a request may be", async () => {
  const most = 4_000_000;
  const long = "가".repeat(9_000);
  const paragraphs = Array.from(
    { length: 90 },
    (_, index) => `<p>${index} ${long}</p>` as const,
  );
  const images = Array.from(
    { length: 10 },
    (_, index) => `<img src="/${index}.png" alt="${long}">` as const,
  );
  using shop = await openWithADraft(
    running,
    draft(),
    pageOf(
      `<div id="box" class="box">${images.join("")}${paragraphs.join("")}</div>`,
      "#box { height: 700px; overflow: hidden; padding: 40px } p { height: 4px; margin: 0; overflow: hidden } img { width: 9px; height: 9px }",
    ),
  );
  const { server, page } = shop;
  server.answers(answered);
  await page.mouse.click(10, 10);
  await assertPicked(page, "#box");
  await sendAt(page);
  await sendInTheChat(await openTheChat(running, page), "words");
  await untilReceived(server, 2);
  const sent = wordsSentTo(server);
  assert.equal(sent.length, 2);
  for (const each of sent) {
    const size = Buffer.byteLength(JSON.stringify(each));
    assert.ok(size <= most && size > most / 2, `${size}`);
    const { elements, texts, images: shown } = readWhatIsSeen(each.seen);
    assert.ok(elements.some(({ selector }) => selector === "#box"));
    assert.ok(texts.length > 0 && texts.length < paragraphs.length);
    for (const [index, { text: written }] of texts.entries())
      assert.equal(written, `${index} ${long}`);
    assert.ok(shown.length > 0);
    for (const [index, { address }] of shown.entries())
      assert.equal(address, `/${index}.png`);
  }
});

test("protocol: Each new request", async () => {
  const kept = change([redPart]);
  const { conversation, ...others } = talk();
  using server = await connectTo(
    running,
    draft([kept], { talks: [{ conversation, ...others }] }),
  );
  await running.browser.setCookie({
    name: "person",
    value: "one",
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
  });
  const page = await running.browser.newPage();
  await page.goto(
    running.putAt(
      "/shop",
      whole(usualPage, { "content-security-policy": "connect-src 'none'" }),
    ),
  );
  const asked = new Array<string>();
  page.on("request", (request) => asked.push(request.url()));
  await turnOnWithTheDraft(running, page, server);
  await pressThePin(page, "문단: words");
  await pressInPebble(page, "해결");
  await pressInPebble(page, "되돌리기");
  await untilItIs(
    () => server.receivedAboutTheDraft.length === 3,
    "three requests did not arrive",
  );
  const address = page.url();
  assert.deepEqual(
    server.receivedAboutTheDraft.map(({ method, path, body }) => ({
      method,
      path,
      body,
    })),
    [
      { method: "POST", path: "/pebble/v1/kept", body: { page: address } },
      {
        method: "POST",
        path: "/pebble/v1/talks/settle",
        body: { page: address, conversation },
      },
      {
        method: "POST",
        path: "/pebble/v1/changes/undo",
        body: { page: address, change: kept.id },
      },
    ],
  );
  for (const { headers } of server.receivedAboutTheDraft) {
    assert.equal(headers["content-type"], "application/json");
    assert.ok(headers.cookie?.includes("person=one"), headers.cookie);
    assert.equal(headers.origin, `chrome-extension://${running.extension.id}`);
  }
  assert.deepEqual(asked, []);
});

test("protocol: A redirect of the question for the draft", async () => {
  using other = await startAServer();
  other.answersAboutTheDraft(keeping(draft([change([redPart])])));
  using server = await connectTo(running, draft());
  server.answersAboutTheDraft(sendingOnTo(`${other.address}/pebble/v1/kept`));
  const page = await openTheShop(running);
  await turnOnWithTheDraft(running, page, server);
  await pause(1_000);
  assert.equal(other.receivedAboutTheDraft.length, 0);
  assert.equal(await looksOf(page, "#part", "color"), black);
  assert.deepEqual((await toolsIn(page)).tools, usualTools);
  await untilThePinsAre(page, []);
});
