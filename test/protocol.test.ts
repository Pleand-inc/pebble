import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";

import { offering, openings } from "pebble/test/asking-with-an-offer";
import {
  repository,
  startABrowserWithPebble,
} from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  openTheChat,
  openWithAChat,
  pressInTheChat,
  sendInTheChat,
  untilTheChatTells,
  writeInTheChat,
} from "pebble/test/chat-of-pebble";
import { connect } from "pebble/test/options-of-pebble";
import {
  click,
  pageOf,
  pressTheActionIn,
  pressTheButton,
} from "pebble/test/pebble-in-a-page";
import {
  openAndSend,
  turnOnAndPick,
  twoParts,
  untilReceived,
  untilTold,
  writeInTheField,
} from "pebble/test/sending-in-a-page";
import {
  answering,
  sendingOnTo,
  startAServer,
  working,
  writing,
} from "pebble/test/server-for-pebble";
import {
  inTheTooltip,
  pressTheOffer,
  untilShown,
} from "pebble/test/what-is-offered";
import type { Page } from "puppeteer-core";
import { z } from "zod";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const unreadable = "서버의 답을 읽지 못했어요. 잠시 뒤에 다시 보내 주세요";

const sentenceOfEachKind = {
  working: "서버가 작업하는 중이에요",
  said: "서버가 답했어요",
  changed: "바꿨어요. 새로고침하면 보여요",
  "signed-out": "서버에 로그인되어 있지 않아요",
  "not-allowed": "이 변경을 할 권한이 없어요",
  failed: "처리하지 못했어요. 잠시 뒤에 다시 보내 주세요",
};

const exampleOfAnAnswer = z.object({
  kind: z.enum([
    "working",
    "said",
    "changed",
    "signed-out",
    "not-allowed",
    "failed",
  ]),
  text: z.string().default(""),
  see: z.string().default(""),
  offer: z
    .object({ label: z.string(), text: z.string() })
    .default({ label: "", text: "" }),
});

const anyFields = z.looseObject({});

function theDocument() {
  return readFileSync(join(repository, "docs/protocol.md"), "utf8");
}

function examplesOf(kind: string, address: string) {
  const blocks = theDocument().matchAll(
    /^```json (?<named>\w+)\n(?<body>.+?)^```$/gmsu,
  );
  return Array.from(blocks, ({ groups }) => groups)
    .filter((block) => block?.named === kind)
    .map((block) =>
      anyFields.parse(
        JSON.parse(
          (block?.body ?? "").replace("https://example.com/", `${address}/`),
        ),
      ),
    );
}

function fieldsOf(value: unknown) {
  const { part, ...others } = z
    .looseObject({ part: anyFields.optional() })
    .parse(value);
  return {
    fields: Object.keys(others).toSorted(),
    fieldsOfThePart: part && Object.keys(part).toSorted(),
  };
}

test("protocol: The examples of the document", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  const requests = examplesOf("request", server.address);
  const [question] = examplesOf("question", server.address);
  const presses = examplesOf("press", server.address);
  const answers = examplesOf("answer", server.address);
  assert.equal(requests.length, 2);
  assert.equal(presses.length, 1);
  assert.equal(answers.length, 7);

  for (const open of openings) {
    server.answers(
      working,
      offering,
      working,
      answering({ kind: "said", text: "done" }),
    );
    const { place } = await open(running);
    await pressTheOffer(place);
    await untilShown(place, { text: "done" });
  }
  assert.deepEqual(
    server.bodiesOfTheSendings().map(fieldsOf),
    requests.map(fieldsOf),
  );
  assert.deepEqual(
    server.presses().map(fieldsOf),
    [...presses, ...presses].map(fieldsOf),
  );
  assert.deepEqual(
    server.questions().map(({ body }) => body),
    [question, question, question, question],
  );

  for (const example of answers) {
    server.answers(answering(example));
    const { kind, text, see, offer } = exampleOfAnAnswer.parse(example);
    const page = await openAndSend(running);
    await untilShown(inTheTooltip(page), {
      sentence:
        see === ""
          ? sentenceOfEachKind[kind]
          : "바꿨어요. 새 탭에서 보기를 누르면 보여요",
      text,
      host: see === "" ? "" : new URL(see).host,
      does: offer.text,
      label: offer.label,
    });
    await page.close();
  }
});

test("protocol: The version of the document", () => {
  const document = theDocument();
  const [, versions = ""] = document.split("\n## The versions\n");
  assert.match(document, /^This is version 1\.1\./mu);
  for (const named of ["A pebble of 1.0", "A server of 1.0"])
    assert.ok(versions.includes(named), named);
  for (const added of ["`see`", "`offer`", "`accepts`"])
    assert.ok(versions.includes(added), added);
});

test("protocol: Words about two pages", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(answering({ kind: "said", text: "text" }));
  const { page, chat } = await openWithAChat(running);
  const address = `${running.addressOf(twoParts)}?category=3#list` as const;
  await page.goto(address);
  await writeInTheChat(chat, "one");
  await chat.keyboard.press("Enter");
  await chat.keyboard.type("two");
  await pressInTheChat(chat, "보내기");
  await untilTheChatTells(chat, [{ text: "text" }]);
  await page.goto(running.addressOf(twoParts));
  await page.evaluate(() => history.pushState(null, "", "/after?page=2"));
  await sendInTheChat(chat, "three");
  await untilTheChatTells(chat, [{}, { text: "text" }]);
  assert.deepEqual(
    server
      .bodiesOfTheSendings()
      .map(({ page: about, part, words }) => ({ about, part, words })),
    [
      { about: address, part: undefined, words: "one\ntwo" },
      { about: page.url(), part: undefined, words: "three" },
    ],
  );
  assert.ok(page.url().endsWith("/after?page=2"));
});

async function sendFromTheTooltip(page: Page) {
  await turnOnAndPick(running, page);
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTold(page, { text: "text" });
}

test("protocol: The tooltip, the chat and another page", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(answering({ kind: "said", text: "text" }));
  const page = await running.open(twoParts);
  await sendFromTheTooltip(page);
  await page.keyboard.press("Escape");
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "words");
  await page.goto(running.addressOf(twoParts));
  await sendFromTheTooltip(page);
  await pressInTheChat(chat, "새 대화");
  await untilTheChatTells(chat, []);
  await sendInTheChat(chat, "words");
  await writeInTheField(page, "words");
  await pressTheButton(page);
  await untilTheChatTells(chat, [{ text: "text" }, { text: "text" }]);
  await sendFromTheTooltip(await running.open(twoParts));

  const values = server
    .bodiesOfTheSendings()
    .map(({ conversation }) => conversation);
  const [first, , , second, , third] = values;
  assert.deepEqual(values, [first, first, first, second, second, third]);
  assert.equal(new Set(values).size, 3);
});

test("protocol: The same words after a new conversation", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(writing("<p>page</p>"));
  const page = await running.open(twoParts);
  await pressTheActionIn(page, running.extension);
  const chat = await openTheChat(running, page);
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTold(page, { sentence: unreadable });
  await pressInTheChat(chat, "새 대화");
  await untilTheChatTells(chat, []);
  await pressTheButton(page);
  await untilReceived(server, 2);
  const [first, second] = server.bodiesOfTheSendings();
  assert.deepEqual(second, first);
});

test("protocol: Words about a link", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(working);
  const page = await running.browser.newPage();
  const address = `${running.addressOf(
    pageOf(
      '<ul><li><a href="/one">one</a></li><li><a class="name wide" href="/two" title="the second"><b>two</b> words</a></li></ul>',
    ),
  )}?category=3#list` as const;
  await page.goto(address);
  const link = "li + li a";
  const html = await page.$eval(link, (element) => element.outerHTML);
  await turnOnAndPick(running, page, link);
  await page.keyboard.type("one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  await pressTheButton(page);
  await untilReceived(server, 1);

  const [received] = server.received;
  assert.equal(received?.method, "POST");
  assert.equal(received.path, "/pebble/v1/requests");
  assert.equal(received.headers["content-type"], "application/json");
  const [sent] = server.sendings();
  assert.ok(sent);
  const { path, ...part } = sent.part;
  assert.deepEqual(
    { page: sent.page, words: sent.words, part },
    {
      page: address,
      words: "one\ntwo",
      part: {
        tag: "a",
        attributes: { class: "name wide", href: "/two", title: "the second" },
        text: "two words",
        html,
      },
    },
  );
  const [selector = "", ...others] = path;
  assert.deepEqual(others, []);
  assert.deepEqual(
    await page.$$eval(selector, (found) => found.map((each) => each.outerHTML)),
    [html],
  );
});

test("protocol: A part in an open shadow root", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(working);
  const page = await running.open(
    pageOf(
      "<p>part</p><section></section><section></section>",
      "",
      `for (const section of document.querySelectorAll("section")) section.attachShadow({ mode: "open" }).innerHTML = "<p>one</p><p id='part'>two</p>";`,
    ),
  );
  await turnOnAndPick(running, page, "section + section >>> #part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilReceived(server, 1);
  const [sent] = server.sendings();
  assert.equal(sent?.part.path.length, 2);
  assert.ok(
    await page.evaluate(([host = "", inside = ""]) => {
      const sections = document.querySelectorAll("section");
      const root = document.querySelector(host)?.shadowRoot;
      return (
        root === sections[1]?.shadowRoot &&
        root?.querySelector(inside) === root?.querySelector("#part")
      );
    }, sent.part.path),
  );
});

test("protocol: The page changes after the pick", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(working);
  const page = await running.open(
    pageOf('<p id="part" class="before">before</p>'),
  );
  const address = page.url();
  await turnOnAndPick(running, page);
  await page.evaluate(() => {
    const part = document.querySelector("#part");
    if (part === null) throw new Error("the page holds no part");
    part.textContent = "after";
    part.className = "after";
    part.remove();
    history.pushState(null, "", "/after");
  });
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilReceived(server, 1);
  const [sent] = server.sendings();
  assert.deepEqual(
    { page: sent?.page, part: sent?.part },
    {
      page: address,
      part: {
        tag: "p",
        attributes: { id: "part", class: "before" },
        path: [
          "html:nth-child(1) > body:nth-child(2) > p#part.before:nth-child(1)",
        ],
        text: "before",
        html: '<p id="part" class="before">before</p>',
      },
    },
  );
});

test("protocol: A part with much in it", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(working);
  const twoUnits = "😀";
  const attribute = `${"a".repeat(999)}${twoUnits}${"a".repeat(99)}` as const;
  const text = `${"b".repeat(1_999)}${twoUnits}` as const;
  const start = `<p id="part" title="${attribute}">${text}<i title="` as const;
  const padding = "c".repeat(19_999 - start.length);
  const page = await running.open(
    pageOf(
      `${start}${padding}${twoUnits}${padding}"></i></p>`,
      "p { overflow-wrap: anywhere }",
    ),
  );
  await turnOnAndPick(running, page);
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilReceived(server, 1);
  const [sent] = server.sendings();
  assert.ok(sent);
  const texts = [
    sent.part.attributes.title ?? "",
    sent.part.text,
    sent.part.html,
  ];
  assert.deepEqual(
    texts.map((each) => ({ length: each.length, whole: each.isWellFormed() })),
    [1_000, 2_000, 20_000].map((length) => ({ length, whole: true })),
  );
});

test("protocol: A part that pebble stands in", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(answering({ kind: "said", text: "text" }));
  const page = await running.open(
    pageOf(
      '<dialog id="part" class="wide"><p>text</p><p>more</p></dialog>',
      "dialog { width: 600px; height: 500px }",
      "document.querySelector('dialog').showModal();",
    ),
  );
  const without = await page.$eval("#part", (part) => {
    if (!(part instanceof HTMLElement)) throw new Error("no part");
    return { text: part.innerText.trim(), html: part.outerHTML };
  });
  await turnOnAndPick(running, page);
  await page.keyboard.type("one");
  await pressTheButton(page);
  await untilTold(page, { text: "text" });
  await page.keyboard.press("Escape");
  await click(page, "#part");
  await page.keyboard.type("two");
  await pressTheButton(page);
  await untilReceived(server, 2);
  const sendings = server.sendings();
  assert.deepEqual(
    sendings.map(({ words }) => words),
    ["one", "two"],
  );
  for (const { part } of sendings)
    assert.deepEqual(part, {
      tag: "dialog",
      attributes: { id: "part", class: "wide", open: "" },
      path: [
        "html:nth-child(1) > body:nth-child(2) > dialog#part.wide:nth-child(1)",
      ],
      ...without,
    });
});

test("protocol: A person who is signed in", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  await running.browser.setCookie(
    ...(["Lax", "Strict"] as const).map((sameSite) => ({
      name: sameSite,
      value: "one",
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite,
    })),
  );
  server.answers(working, answering({ kind: "said", text: "secret" }));
  const page = await running.browser.newPage();
  await page.goto(
    running.addressAtAnotherSiteOf(
      pageOf(
        '<p id="part">part</p>',
        "",
        "var seen = []; new MutationObserver((changes) => { for (const { addedNodes } of changes) for (const node of addedNodes) seen.push(node.outerHTML ?? node.data); seen.push(document.documentElement.innerText); }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });",
      ),
      { "content-security-policy": "connect-src 'none'" },
    ),
  );
  const requests = new Array<string>();
  page.on("request", (request) => requests.push(request.url()));
  await turnOnAndPick(running, page);
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTold(page, { text: "secret" });

  assert.equal(server.received.length, 2);
  for (const { headers } of server.received) {
    assert.equal(
      headers.origin,
      "chrome-extension://ghokpeoahgbjhdfhkehgmcejhlfcobbi",
    );
    assert.ok(headers.cookie?.includes("Lax=one"), headers.cookie);
    assert.ok(headers.cookie?.includes("Strict=one"), headers.cookie);
  }
  assert.deepEqual(requests, []);
  const seen = z.array(z.string()).parse(await page.evaluate("seen"));
  assert.ok(seen.length > 0);
  assert.deepEqual(
    seen.filter((each) => each.includes("secret")),
    [],
  );
});

test("protocol: A server that sends on to another address", async () => {
  using server = await startAServer();
  using other = await startAServer();
  await connect(running, server.address);
  const address = "/pebble/elsewhere";
  server.answers(
    sendingOnTo(`${other.address}${address}`),
    sendingOnTo(address),
  );
  const page = await openAndSend(running);
  await untilTold(page, { sentence: unreadable });
  await pressTheButton(page);
  await untilReceived(server, 2);
  await untilTold(page, { sentence: unreadable });
  assert.equal(server.sendings().length, 2);
  assert.equal(server.received.length, 2);
  assert.equal(other.received.length, 0);
});

test("protocol: The same words after no end", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(writing("<p>page</p>"));
  const page = await openAndSend(running);
  await untilTold(page, { sentence: unreadable });
  await pressTheButton(page);
  await untilReceived(server, 2);
  const [first, second] = server.sendings();
  assert.deepEqual(second, first);
});

test("protocol: Other words, another part and a request that ended", async () => {
  using server = await startAServer();
  await connect(running, server.address);
  server.answers(
    writing(""),
    writing(""),
    answering({ kind: "failed" }),
    working,
  );
  const page = await openAndSend(running, "words", twoParts);
  await untilTold(page, { sentence: unreadable });
  await writeInTheField(page, "!");
  await pressTheButton(page);
  await untilReceived(server, 2);
  await untilTold(page, { sentence: unreadable });
  await click(page, "#other");
  await pressTheButton(page);
  await untilTold(page, { sentence: sentenceOfEachKind.failed });
  await pressTheButton(page);
  await untilTold(page, { sentence: sentenceOfEachKind.working });
  const sendings = server.sendings();
  assert.deepEqual(
    sendings.map(({ words, part }) => [words, part.attributes.id]),
    [
      ["words", "part"],
      ["words!", "part"],
      ["words!", "other"],
      ["words!", "other"],
    ],
  );
  assert.equal(new Set(sendings.map(({ id }) => id)).size, 4);
});
