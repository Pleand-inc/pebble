import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  buttonAtARequest,
  closeTheChat,
  isWhollySeen,
  openTheChat,
  openWithAChat,
  placesInTheLog,
  pressInTheChat,
  pressForTheChat,
  sendInTheChat,
  shownInTheChat,
  theChatBeside,
  untilTheChatShows,
  untilTheChatTells,
  writeInTheChat,
} from "pebble/test/chat-of-pebble";
import { contrastOf, isLight } from "pebble/test/contrast";
import {
  change as changeOf,
  changing,
  draft,
  openWithADraft,
  redPart,
  talk,
  turn,
  wordsWithADraft,
} from "pebble/test/draft-of-a-server";
import {
  connect,
  connectIn,
  disconnect,
  openTheOptions,
} from "pebble/test/options-of-pebble";
import {
  actionIn,
  boxIn,
  click,
  composeALetter,
  eventually,
  heardIn,
  holdsPebble,
  listeningTo,
  pageOf,
  buttonOfPebble,
  pressInPebble,
  pressTheActionIn,
  pressTheButton,
  shownIn,
  untilDrawn,
  workerOf,
} from "pebble/test/pebble-in-a-page";
import {
  assertNothingArrives,
  openAndSend,
  placeOfTheTabInFront,
  signInInTheNewTab,
  tabsWith,
  takeTheAccessBack,
  twoParts,
  untilATabWith,
  untilReceived,
  untilTheHintSays,
  untilTold,
} from "pebble/test/sending-in-a-page";
import {
  answering,
  answeringEach,
  dropping,
  heldBack,
  signedInOr,
  silent,
  startAServer,
  working,
  writing,
} from "pebble/test/server-for-pebble";
import type { Reply } from "pebble/test/server-for-pebble";
import { untilThePinsAre } from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const said = "서버가 답했어요";
const changed = "바꿨어요. 새로고침하면 보여요";
const changedElsewhere = "바꿨어요. 보낸 페이지를 열면 보여요";
const notAllowed = "이 변경을 할 권한이 없어요";
const failed = "처리하지 못했어요. 잠시 뒤에 다시 보내 주세요";
const signedOut = "서버에 로그인되어 있지 않아요";
const sending = "보내는 중이에요";
const works = "서버가 작업하는 중이에요";
const askingOn = "답을 받지 못했어요. 계속 확인하고 있어요";
const stopped = "더 기다리지 않아요. 서버는 계속할 수 있어요";
const unreachable = "서버에 닿지 못했어요. 잠시 뒤에 다시 보내 주세요";
const unreadable = "서버의 답을 읽지 못했어요. 잠시 뒤에 다시 보내 주세요";
const withoutAServer = "연결된 서버가 없어서 보내지 못했어요";
const withoutAccess = "서버 접근이 꺼져 있어요";
const disconnected = "보낸 서버와 연결이 끊겨서 더 확인하지 못해요";
const unseenPage =
  "이 페이지의 주소를 알 수 없어요. 주소창 옆의 pebble을 누르고 다시 보내 주세요";

const waits = { sentence: works, acts: ["그만 기다리기"], isWaiting: true };

const change = answering({ kind: "changed" });
const saying = (text: string) => answering({ kind: "said", text });

async function startAndConnect(...replies: Reply[]) {
  const server = await startAServer();
  server.answers(...replies);
  await connect(running, server.address);
  return server;
}

async function pressAtARequest(chat: Page, words: string, name: string) {
  await (await buttonAtARequest(chat, words, name)).click();
}

function widthOf(page: Page) {
  return page.evaluate(() => innerWidth);
}

function visibilityOf(chat: Page) {
  return chat.evaluate(() => document.visibilityState);
}

function hasTheFocus(chat: Page) {
  return chat.evaluate(() => {
    const { activeElement } = document;
    return activeElement?.ariaLabel ?? activeElement?.textContent;
  });
}

async function moveTheFocusTo(chat: Page, name: string) {
  await eventually(async () => {
    await chat.keyboard.press("Tab");
    assert.equal(await hasTheFocus(chat), name);
  });
}

test("chat: The button of the hint", async () => {
  const page = await running.open(
    pageOf(
      "<p>part</p>",
      "",
      listeningTo("pointerdown focusin click", "document"),
    ),
  );
  await page.setViewport(null);
  await pressTheActionIn(page, running.extension);
  const widthBefore = await widthOf(page);
  const chat = await openTheChat(running, page);
  await untilTheChatShows(chat, { focused: "textarea", written: "" });
  assert.equal(await chat.$eval("h1", (title) => title.textContent), "채팅");
  assert.ok(await chat.$('::-p-aria([role="button"][name="보내기"])'));
  await chat.keyboard.type("a");
  await untilTheChatShows(chat, { written: "a" });
  await eventually(async () => {
    const taken = widthBefore - (await widthOf(page));
    const width = await widthOf(chat);
    assert.ok(taken >= width && taken < width + 32, `${taken} and ${width}`);
  });
  assert.deepEqual(await heardIn(page), []);
  assert.equal((await shownIn(page))?.tooltip, null);

  const other = await running.open(twoParts);
  await other.bringToFront();
  await eventually(async () => {
    assert.equal(await visibilityOf(chat), "hidden");
  });
  await other.close();
});

test("chat: The button is pressed again", async () => {
  const { page, chat } = await openWithAChat(running);
  await writeInTheChat(chat, "words");
  await pressForTheChat(page);
  await pause(500);
  await untilTheChatShows(chat, { written: "words" });
  assert.equal(await visibilityOf(chat), "visible");
});

test("chat: No pointer", async () => {
  using _ = await startAndConnect(saying("line\n".repeat(100)));
  const page = await running.open(pageOf('<a href="/elsewhere">link</a>'));
  await pressTheActionIn(page, running.extension);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const chat = await theChatBeside(running, page);
  await untilTheChatShows(chat, { focused: "textarea" });
  await chat.keyboard.type("words");
  await chat.keyboard.press("Tab");
  await chat.keyboard.press("Enter");
  await untilTheChatTells(chat, [{ words: "words", sentence: said }]);
  await untilTheChatShows(chat, { focused: "textarea" });
  await chat.keyboard.down("Shift");
  await chat.keyboard.press("Tab");
  await chat.keyboard.up("Shift");
  assert.equal(await hasTheFocus(chat), "대화");
  const { scrolled } = await placesInTheLog(chat);
  await chat.keyboard.press("ArrowDown");
  await eventually(async () => {
    assert.ok((await placesInTheLog(chat)).scrolled > scrolled);
  });
});

test("chat: Each button without a pointer", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  const press = async (name: string, focusAfter: string) => {
    await chat.bringToFront();
    await moveTheFocusTo(chat, name);
    await chat.keyboard.press("Enter");
    await eventually(async () => {
      assert.equal(await hasTheFocus(chat), focusAfter);
    });
  };

  await sendInTheChat(chat, "one");
  await untilTheChatTells(chat, [waits]);
  await press("그만 기다리기", "대화");
  await untilTheChatTells(chat, [{ sentence: stopped }]);
  server.answers(signedInOr(server, silent));
  await press("다시 보내기", "다시 보내기");
  await untilTheChatTells(chat, [{}, { sentence: signedOut }]);
  await press("로그인", "로그인");
  await (await untilATabWith(running, "/login")).close();
  await disconnect(running);
  await page.bringToFront();
  await chat.evaluate(() => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  });
  await sendInTheChat(chat, "two");
  await untilTheChatTells(chat, [{}, {}, { sentence: withoutAServer }]);
  await press("서버 연결", "서버 연결");
  const options = await untilATabWith(running, "/options.html");
  await connectIn(options, server.address);
  await options.close();
  server.answers(change);
  await page.bringToFront();
  await sendInTheChat(chat, "three");
  await untilTheChatTells(chat, [{}, {}, {}, { sentence: changed }]);
  await Promise.all([page.waitForNavigation(), press("새로고침", "대화")]);

  const { letGo, until } = heldBack();
  server.answers(until(saying("line\n".repeat(100))));
  await sendInTheChat(chat, "four");
  await untilTheChatTells(chat, [{}, {}, {}, {}, { isWaiting: true }]);
  await untilDrawn(chat);
  await chat.$eval(".log", (log) => log.scrollTo(0, 0));
  letGo();
  await chat.waitForSelector(".newer:not([hidden])");
  await press("새 답 보기", "대화");
  await press("새 대화", "");
  await untilTheChatTells(chat, []);
  await untilTheChatShows(chat, { focused: "textarea" });
});

async function openWithMuchGoingOn() {
  const { letGo, until } = heldBack();
  const server = await startAndConnect(
    answeringEach({ first: saying("text"), second: until(change) }),
  );
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await sendInTheChat(chat, "second");
  await writeInTheChat(chat, "third");
  return { server, page, chat, letGo };
}

test("chat: The page is loaded again beside a chat", async () => {
  const { server, page, chat, letGo } = await openWithMuchGoingOn();
  using _ = server;
  await page.reload();
  await untilTheChatShows(chat, { written: "third" });
  await untilTheChatTells(chat, [
    { words: "first", text: "text" },
    { words: "second", isWaiting: true },
  ]);
  letGo();
  await untilTheChatTells(chat, [{}, { sentence: changed }]);
});

test("chat: A page of another site beside a chat", async () => {
  const { server, page, chat, letGo } = await openWithMuchGoingOn();
  using _ = server;
  await page.goto(running.addressAtAnotherSiteOf(twoParts));
  await untilTheChatShows(chat, { written: "third" });
  await untilTheChatTells(chat, [
    { words: "first", text: "text" },
    { words: "second", isWaiting: true },
  ]);
  letGo();
  await untilTheChatTells(chat, [{}, { sentence: changedElsewhere }]);
});

test("chat: pebble is turned off beside a chat", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await untilTheChatTells(chat, [waits]);
  await pressTheActionIn(page, running.extension);
  assert.equal(await holdsPebble(page), false);
  await sendInTheChat(chat, "second");
  await untilTheChatTells(chat, [waits, waits]);
  server.answers(saying("text"));
  await untilTheChatTells(chat, [{ text: "text" }, { text: "text" }]);
});

test("chat: The chat is closed while the server works", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await untilTheChatTells(chat, [waits]);
  await writeInTheChat(chat, "second");
  await closeTheChat(chat);
  server.answers(change);
  const again = await openTheChat(running, page);
  await untilTheChatTells(again, [{ words: "first", sentence: changed }]);
  await untilTheChatShows(again, { written: "second" });
  assert.equal(server.bodiesOfTheSendings().length, 1);
});

test("chat: Two tabs", async () => {
  using server = await startAndConnect(working);
  const first = await openWithAChat(running);
  await sendInTheChat(first.chat, "first");
  await untilTheChatTells(first.chat, [{ words: "first", ...waits }]);
  await writeInTheChat(first.chat, "more");
  const { tabId } = await actionIn(first.page, running.extension);
  const second = await openWithAChat(running);
  await sendInTheChat(second.chat, "second");
  await untilTheChatTells(second.chat, [{ words: "second", ...waits }]);
  await first.page.close();
  await pause(500);
  const { length } = server.questions();
  await untilReceived(server, server.received.length + 3);
  const [, sent] = server.bodiesOfTheSendings();
  for (const { path } of server.questions().slice(length))
    assert.equal(path, `/pebble/v1/requests/${sent?.id}`);
  const worker = await workerOf(running.extension);
  const keys = await worker.evaluate(async () =>
    Object.keys(await chrome.storage.session.get(null)),
  );
  assert.deepEqual(
    keys.filter((key) => key.endsWith(` ${tabId}`)),
    [],
  );
});

test("chat: What outlives the browser", async () => {
  const kept = draft([changeOf([redPart])], { talks: [talk()] });
  using shop = await openWithADraft(running, kept);
  const { server, page } = shop;
  await pressInPebble(page, "닫기");
  server.answers(changing(draft([], { revision: 2 }), { text: "text" }));
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ text: "text" }]);
  await writeInTheChat(chat, "more");
  const outliving = await chat.evaluate(async () => ({
    local: await chrome.storage.local.get(null),
    sync: await chrome.storage.sync.get(null),
    page: localStorage.length,
    databases: await indexedDB.databases(),
  }));
  assert.deepEqual(outliving, {
    local: {
      server: server.address,
      "asked for the access to": [running.shop],
    },
    sync: {},
    page: 0,
    databases: [],
  });
});

test("chat: Two parts and the page with a draft", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  let revision = 1;
  const talks = new Array<unknown>();
  server.answers((response, received) => {
    const { conversation, words, place } = wordsWithADraft.parse(received.body);
    revision += 1;
    if (place !== undefined)
      talks.push(talk({ conversation, place, turns: [turn(words)] }));
    changing(draft([], { revision, talks }), { text: `to ${words}` })(response);
  });
  await click(page, "#part");
  await page.keyboard.type("one");
  await pressTheButton(page);
  await untilTold(page, { text: "to one" });
  await click(page, "#other");
  await page.keyboard.type("two");
  await pressTheButton(page);
  await untilTold(page, { text: "to two" });
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "three");
  await untilTheChatTells(chat, [
    { words: "one", text: "to one" },
    { words: "two", text: "to two" },
    { words: "three", text: "to three" },
  ]);
  await pressInTheChat(chat, "새 대화");
  await untilTheChatTells(chat, []);
  await untilThePinsAre(page, ["문단: one", "문단: two"]);
});

test("chat: Words while the server works", async () => {
  const [first, second] = [heldBack(), heldBack()];
  using _ = await startAndConnect(
    answeringEach({
      first: first.until(saying("to the first")),
      second: second.until(saying("to the second")),
    }),
  );
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await untilTheChatShows(chat, { written: "", focused: "textarea" });
  await sendInTheChat(chat, "second");
  await untilTheChatShows(chat, { written: "", focused: "textarea" });
  await untilTheChatTells(chat, [
    { words: "first", isWaiting: true },
    { words: "second", isWaiting: true },
  ]);
  second.letGo();
  await untilTheChatTells(chat, [
    { words: "first", text: "", isWaiting: true },
    { words: "second", text: "to the second" },
  ]);
  first.letGo();
  await untilTheChatTells(chat, [
    { words: "first", text: "to the first" },
    { words: "second", text: "to the second" },
  ]);
});

const pageWithAnImage = pageOf(
  '<p id="part">part <b>of</b> the page</p><img id="other" width="200" height="50" alt="">',
);

test("chat: A part, and then the page", async () => {
  using _ = await startAndConnect(
    answeringEach({
      one: saying("1"),
      two: saying("2"),
      three: saying("3"),
    }),
  );
  const page = await openAndSend(running, "one", pageWithAnImage);
  await untilTold(page, { text: "1" });
  await page.keyboard.press("Escape");
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "two");
  await untilTheChatTells(chat, [{}, { text: "2" }]);
  await page.bringToFront();
  await click(page, "#other");
  await page.keyboard.type("three");
  await pressTheButton(page);
  await untilTheChatTells(chat, [
    { part: "고른 부분: part of the page", words: "one", text: "1" },
    { part: "", words: "two", text: "2" },
    { part: "고른 부분", words: "three", text: "3" },
  ]);
  assert.ok(
    await chat.$eval(".request", (request) => {
      const [part, words] = [".part", ".words"].map((selector) =>
        request.querySelector(selector)?.getBoundingClientRect(),
      );
      return part && words && part.bottom <= words.top;
    }),
  );
});

test("chat: A part with a long text", async () => {
  using _ = await startAndConnect(saying("text"));
  const lines = "<br>".padStart(170, "ab ").repeat(3);
  const page = await openAndSend(
    running,
    "words",
    pageOf(`<p id="part">${lines}</p>`),
  );
  await untilTold(page, { text: "text" });
  await page.keyboard.press("Escape");
  const chat = await openTheChat(running, page);
  await untilTheChatTells(chat, [{ words: "words" }]);
  const { part, words } = await chat.$eval(".request", (request) => {
    const heightAndWidth = (selector: string) => {
      const shown = request.querySelector(selector);
      if (shown === null) throw new Error(`no ${selector}`);
      const { width, height } = shown.getBoundingClientRect();
      const { lineHeight } = getComputedStyle(shown);
      return { width, height, lineHeight: Number.parseFloat(lineHeight) };
    };
    return { part: heightAndWidth(".part"), words: heightAndWidth(".words") };
  });
  assert.equal(part.height, part.lineHeight);
  assert.equal(part.width, words.width);
});

test("chat: The page is loaded again while the server works for the tooltip", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await page.keyboard.press("Escape");
  const chat = await openTheChat(running, page);
  await untilTheChatTells(chat, [waits]);
  await page.reload();
  server.answers(change);
  await untilTheChatTells(chat, [{ words: "words", isWaiting: false }]);
  assert.equal(server.bodiesOfTheSendings().length, 1);
});

test("chat: The tooltip sends the same request again", async () => {
  using _ = await startAndConnect(writing("<p>page</p>"), saying("text"));
  const { page, chat } = await openWithAChat(running);
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTheChatTells(chat, [{ words: "words", sentence: unreadable }]);
  await untilTold(page, { sentence: unreadable });
  await pressTheButton(page);
  await untilTheChatTells(chat, [{ words: "words", text: "text" }]);
});

test("chat: A new conversation", async () => {
  using server = await startAndConnect(
    answeringEach({ first: saying("text"), second: working }),
  );
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await sendInTheChat(chat, "second");
  await untilTheChatTells(chat, [{ text: "text" }, waits]);
  await writeInTheChat(chat, "third");
  await pressInTheChat(chat, "새 대화");
  await untilTheChatTells(chat, []);
  await untilTheChatShows(chat, { written: "third", focused: "textarea" });
  await assertNothingArrives(server);
  await closeTheChat(chat);
  const again = await openTheChat(running, page);
  await untilTheChatShows(again, { written: "third" });
  await pause(500);
  assert.deepEqual((await shownInTheChat(again)).requests, []);
});

test("chat: A new conversation while the tooltip waits", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTheChatTells(chat, [waits]);
  await pressInTheChat(chat, "새 대화");
  await untilTheChatTells(chat, []);
  server.answers(change);
  await untilTold(page, { sentence: changed });
  assert.deepEqual((await shownInTheChat(chat)).requests, []);
});

test("chat: Words on a page of another site", async () => {
  using server = await startAndConnect(saying("text"));
  const { page, chat } = await openWithAChat(running);
  const address = running.addressAtAnotherSiteOf(twoParts);
  await page.goto(address);
  await writeInTheChat(chat, "words");
  await pressInTheChat(chat, "보내기");
  await untilTheChatShows(chat, { sentence: unseenPage, written: "words" });
  assert.ok(await chat.$(`::-p-aria([role="status"])`));
  assert.equal(server.received.length, 0);
  await pressTheActionIn(page, running.extension);
  await pressInTheChat(chat, "보내기");
  await untilTheChatTells(chat, [{ words: "words", text: "text" }]);
  await untilTheChatShows(chat, { sentence: "", written: "" });
  assert.deepEqual(
    server.bodiesOfTheSendings().map((each) => each.page),
    [address],
  );
});

test("chat: Words on a page of the browser itself", async () => {
  using server = await startAndConnect(saying("text"));
  const { page, chat } = await openWithAChat(running);
  await page.goto("chrome://version");
  await writeInTheChat(chat, "words");
  await pressInTheChat(chat, "보내기");
  await untilTheChatShows(chat, { sentence: unseenPage, written: "words" });
  assert.equal(server.received.length, 0);
});

test("chat: An empty field and a field of spaces in the chat", async () => {
  using server = await startAndConnect(saying("text"));
  const { chat } = await openWithAChat(running);
  const empty = { sentence: "바꿀 내용을 적어 주세요", focused: "textarea" };
  await pressInTheChat(chat, "보내기");
  await untilTheChatShows(chat, empty);
  assert.equal(
    await chat.$eval('::-p-aria([role="status"])', (each) => each.textContent),
    empty.sentence,
  );
  await chat.keyboard.press("Space");
  await untilTheChatShows(chat, { sentence: "" });
  await chat.keyboard.press("Enter");
  await pressInTheChat(chat, "보내기");
  await untilTheChatShows(chat, { ...empty, written: " \n" });
  await chat.keyboard.type("a");
  await untilTheChatShows(chat, { sentence: "" });
  assert.equal(server.received.length, 0);
});

test("chat: Each kind of answer in the chat", async () => {
  const { letGo, until } = heldBack();
  using server = await startAndConnect(
    until(working),
    dropping,
    working,
    change,
  );
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  for (const sentence of [sending, works, askingOn, works]) {
    await untilTheChatTells(chat, [{ ...waits, sentence }]);
    letGo();
  }
  await untilTheChatTells(chat, [
    { sentence: changed, isWaiting: false, acts: ["새로고침"] },
  ]);
  for (const { reply, ...expected } of [
    { reply: saying("text"), sentence: said, text: "text" },
    {
      reply: answering({ kind: "changed", text: "text" }),
      sentence: changed,
      text: "text",
    },
    {
      reply: answering({ kind: "not-allowed", text: "text" }),
      sentence: notAllowed,
      text: "text",
    },
    {
      reply: answering({ kind: "failed", text: "text" }),
      sentence: failed,
      text: "text",
    },
    { reply: writing("<p>page</p>"), sentence: unreadable, text: "" },
    { reply: dropping, sentence: unreachable, text: "" },
  ]) {
    server.answers(reply);
    await sendInTheChat(chat, expected.sentence);
    await eventually(async () => {
      const { requests } = await shownInTheChat(chat);
      assert.partialDeepStrictEqual(requests.at(-1), {
        ...expected,
        isWaiting: false,
      });
    });
  }
  assert.deepEqual(
    await chat.$$eval(".answer > p", (sentences) =>
      sentences
        .filter(({ clientHeight }) => clientHeight <= 1)
        .map(({ textContent }) => textContent),
    ),
    [said],
  );
});

test("chat: Markup in the chat", async () => {
  using server = await startAndConnect();
  const text = `<img src="${server.address}/image"><script>document.title = "run"</script>\n${server.address}/link`;
  server.answers(saying(text));
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ text }]);
  assert.deepEqual(
    await chat.$eval(".text", (shown) => ({
      elements: shown.childElementCount,
      breaks: getComputedStyle(shown).whiteSpaceCollapse,
    })),
    { elements: 0, breaks: "preserve" },
  );
  assert.equal(await chat.title(), "pebble");
  assert.deepEqual(server.visited, []);
});

test("chat: A request that never ends", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await sendInTheChat(chat, "second");
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("third");
  await pressTheButton(page);
  await untilTheChatTells(chat, [waits, waits, waits]);
  await pressAtARequest(chat, "first", "그만 기다리기");
  await pressAtARequest(chat, "third", "그만 기다리기");
  const ended = { sentence: stopped, isWaiting: false };
  await untilTheChatTells(chat, [ended, waits, ended]);
  await untilTold(page, { ...ended, words: "third", act: "보내기" });
  const { length } = server.received;
  await untilReceived(server, length + 2);
  const [, second] = server.bodiesOfTheSendings();
  for (const { path } of server.received.slice(length))
    assert.equal(path, `/pebble/v1/requests/${second?.id}`);
});

test("chat: The same request again", async () => {
  using server = await startAndConnect(writing("<p>page</p>"), saying("text"));
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [
    { sentence: unreadable, acts: ["다시 보내기"] },
  ]);
  await pressInTheChat(chat, "다시 보내기");
  await untilTheChatTells(chat, [{ words: "words", text: "text", acts: [] }]);
  const [first, second, ...others] = server.bodiesOfTheSendings();
  assert.deepEqual(second, first);
  assert.deepEqual(others, []);
});

test("chat: Words again after an end", async () => {
  using server = await startAndConnect(
    answeringEach({
      page: answering({ kind: "failed" }),
      part: answering({ kind: "not-allowed" }),
    }),
  );
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "page");
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("part");
  await pressTheButton(page);
  await untilTheChatTells(chat, [
    { sentence: failed },
    { sentence: notAllowed },
  ]);
  await page.goto(running.addressOf(twoParts));
  await pressAtARequest(chat, "page", "다시 보내기");
  await untilTheChatTells(chat, [{}, {}, { sentence: failed }]);
  await pressAtARequest(chat, "part", "다시 보내기");
  await untilTheChatTells(chat, [
    { words: "page" },
    { words: "part" },
    { words: "page", part: "" },
    { words: "part", part: "고른 부분: part", sentence: notAllowed },
  ]);
  const sendings = server.bodiesOfTheSendings();
  assert.equal(new Set(sendings.map(({ id }) => id)).size, 4);
  const [aboutThePage, aboutThePart, ...again] = sendings.map(
    ({ page: address, part, words }) => ({ address, part, words }),
  );
  assert.deepEqual(again, [aboutThePage, aboutThePart]);
  assert.equal(aboutThePart?.part?.attributes.id, "part");
});

test("chat: Words again after the person stopped waiting", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTheChatTells(chat, [waits]);
  await pressInTheChat(chat, "그만 기다리기");
  await untilTold(page, { sentence: stopped });
  await pressInTheChat(chat, "다시 보내기");
  await untilTheChatTells(chat, [{ sentence: stopped }, waits]);
  const [first, second, ...others] = server.bodiesOfTheSendings();
  assert.deepEqual(others, []);
  assert.notEqual(second?.id, first?.id);
  assert.deepEqual(second?.part, first?.part);
  await pause(3_000);
  await untilTold(page, { sentence: stopped, isWaiting: false });
});

test("chat: The page is loaded from the chat", async () => {
  using _ = await startAndConnect(change);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await page.evaluate("var isTheFirst = true");
  await untilTheChatTells(chat, [{ sentence: changed, acts: ["새로고침"] }]);
  await pause(1_000);
  assert.equal(await page.evaluate("isTheFirst"), true);
  await Promise.all([
    page.waitForNavigation(),
    pressInTheChat(chat, "새로고침"),
  ]);
  assert.equal(await page.evaluate("typeof isTheFirst"), "undefined");
  await untilTheChatTells(chat, [{ sentence: "바꿨어요", acts: [] }]);
});

test("chat: A change that is told beside another page", async () => {
  using _ = await startAndConnect(change);
  const { page, chat } = await openWithAChat(running);
  const address = page.url();
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ sentence: changed }]);
  await page.goto(running.addressOf(twoParts));
  await untilTheChatTells(chat, [{ sentence: changedElsewhere, acts: [] }]);
  await page.goto(address);
  await untilTheChatTells(chat, [{ sentence: "바꿨어요", acts: [] }]);
});

test("chat: The person signs in and sends again from the chat", async () => {
  using server = await startAndConnect();
  server.answers(signedInOr(server, saying("text")));
  const page = await running.open(twoParts);
  await running.open(twoParts);
  await running.open(twoParts);
  await pressTheActionIn(page, running.extension);
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [
    { sentence: signedOut, acts: ["로그인", "다시 보내기"], isWaiting: false },
  ]);
  const place = await placeOfTheTabInFront(running);
  await pressInTheChat(chat, "로그인");
  const tab = await signInInTheNewTab(running);
  assert.equal(await placeOfTheTabInFront(running), place + 1);
  await tab.close();
  await page.bringToFront();
  await untilTheChatTells(chat, [
    { sentence: "로그인한 뒤에 다시 보내 주세요" },
  ]);
  await pressInTheChat(chat, "다시 보내기");
  await untilTheChatTells(chat, [{ text: "text" }]);
  const [first, second] = server.bodiesOfTheSendings();
  assert.deepEqual(second, first);
  assert.ok(server.received[1]?.headers.cookie?.includes(server.cookie));
});

test("chat: A session that ends while the chat waits", async () => {
  using server = await startAndConnect();
  server.answers(working, signedInOr(server, change));
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  const asked = {
    sentence: signedOut,
    acts: ["로그인", "그만 기다리기"],
    isWaiting: true,
  };
  await untilTheChatTells(chat, [asked]);
  await pressInTheChat(chat, "로그인");
  await untilATabWith(running, "/login");
  await untilTheChatTells(chat, [asked]);
  await (await signInInTheNewTab(running)).close();
  await page.bringToFront();
  await untilTheChatTells(chat, [{ sentence: changed }]);
  assert.equal(server.bodiesOfTheSendings().length, 1);
});

test("chat: A server is connected after the words were sent", async () => {
  using server = await startAServer();
  server.answers(saying("text"));
  await disconnect(running);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [
    { sentence: withoutAServer, acts: ["서버 연결", "다시 보내기"] },
  ]);
  await pressInTheChat(chat, "서버 연결");
  await untilTheChatTells(chat, [
    { sentence: "서버를 연결한 뒤에 다시 보내 주세요" },
  ]);
  const options = await untilATabWith(running, "/options.html");
  await connectIn(options, server.address);
  await options.close();
  await page.bringToFront();
  await pressInTheChat(chat, "다시 보내기");
  await untilTheChatTells(chat, [{ words: "words", text: "text" }]);
});

test("chat: The options are opened another way", async () => {
  using server = await startAndConnect(saying("text"));
  await takeTheAccessBack(running, server);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ sentence: withoutAccess }]);
  assert.equal(server.received.length, 0);
  const options = await openTheOptions(running);
  await connectIn(options, server.address);
  await options.close();
  await page.bringToFront();
  await pressInTheChat(chat, "다시 보내기");
  await untilTheChatTells(chat, [{ words: "words", text: "text" }]);
});

test("chat: The access is taken back while the chat waits", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [waits]);
  await takeTheAccessBack(running, server);
  await untilTheChatTells(chat, [
    { sentence: withoutAccess, acts: ["서버 연결", "그만 기다리기"] },
  ]);
  await assertNothingArrives(server);
  server.answers(change);
  await connect(running, server.address);
  await page.bringToFront();
  await untilTheChatTells(chat, [{ sentence: changed }]);
});

test("chat: Another server and no server while the chat waits", async () => {
  using first = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "first");
  await untilTheChatTells(chat, [waits]);
  using second = await startAndConnect(working);
  await page.bringToFront();
  const dropped = {
    sentence: disconnected,
    acts: ["다시 보내기"],
    isWaiting: false,
  };
  await untilTheChatTells(chat, [dropped]);
  assert.equal(second.received.length, 0);
  await sendInTheChat(chat, "second");
  await untilTheChatTells(chat, [dropped, waits]);
  await disconnect(running);
  await page.bringToFront();
  await untilTheChatTells(chat, [dropped, dropped]);
  await assertNothingArrives(first, second);
});

test("chat: The tooltip and the chat wait for one request", async () => {
  using server = await startAndConnect(
    working,
    working,
    working,
    working,
    change,
  );
  const { page, chat } = await openWithAChat(running);
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTheChatTells(chat, [{ sentence: changed }]);
  await untilTold(page, { sentence: changed });
  assert.equal(server.bodiesOfTheSendings().length, 1);
  assert.equal(server.received.length, 5);
  for (const [index, { at }] of server.received.entries()) {
    if (index === 0) continue;
    const pauseBefore = at - (server.received[index - 1]?.answeredAt ?? 0);
    assert.ok(pauseBefore >= 2_000 && pauseBefore < 10_000, `${pauseBefore}`);
  }
});

test("chat: Nobody looks", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [waits]);
  await closeTheChat(chat);
  await pressTheActionIn(page, running.extension);
  await assertNothingArrives(server);
});

test("chat: Chrome ends the worker beside a chat", async () => {
  using server = await startAndConnect(working);
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [waits]);
  const worker = await workerOf(running.extension);
  await worker.close();
  await untilReceived(server, server.received.length + 1);
  server.answers(change);
  await untilTheChatTells(chat, [{ sentence: changed }]);
});

test("chat: Enter in the chat", async () => {
  using server = await startAndConnect(saying("text"));
  const { chat } = await openWithAChat(running);
  await writeInTheChat(chat, "one");
  await chat.keyboard.press("Enter");
  await chat.keyboard.type("two");
  await untilTheChatShows(chat, { written: "one\ntwo" });
  await composeALetter(chat);
  await chat.keyboard.press("Enter");
  await untilDrawn(chat);
  const { written, requests } = await shownInTheChat(chat);
  assert.ok(written?.startsWith("one\ntwo하"), written);
  assert.deepEqual(requests, []);
  assert.equal(server.received.length, 0);
});

test("chat: A double click and a key held down in the chat", async () => {
  using server = await startAndConnect(working);
  const { chat } = await openWithAChat(running);
  await writeInTheChat(chat, "double click");
  await pressInTheChat(chat, "보내기", 2);
  await untilTheChatTells(chat, [waits]);
  await writeInTheChat(chat, "key");
  await chat.keyboard.press("Tab");
  for (let times = 0; times < 8; times += 1) {
    await chat.keyboard.down("Enter");
    await pause(30);
  }
  await chat.keyboard.up("Enter");
  await untilTheChatTells(chat, [waits, waits]);
  await untilTheChatShows(chat, { written: "" });
  const stopping = await buttonAtARequest(chat, "key", "그만 기다리기");
  await stopping.click({ count: 2 });
  await untilTheChatTells(chat, [waits, { sentence: stopped }]);
  await pause(500);
  assert.deepEqual(
    server.bodiesOfTheSendings().map(({ words }) => words),
    ["double click", "key"],
  );

  server.answers(signedInOr(server, silent));
  const signingIn = await buttonAtARequest(chat, "double click", "로그인");
  await signingIn.click({ count: 2 });
  await (await untilATabWith(running, "/login")).waitForSelector("button");
  await pause(500);
  const tabs = await tabsWith(running, "/login");
  assert.equal(tabs.length, 1);
  await Promise.all(tabs.map((tab) => tab.close()));
});

async function sendUntilItIsLong(chat: Page) {
  const each = "words\nof\nthree lines";
  await untilTheChatShows(chat, { focused: "textarea" });
  for (let count = 0; count < 8; count += 1) {
    await chat.$eval(
      "textarea",
      (field, words) => {
        field.value = words;
      },
      each,
    );
    await pressInTheChat(chat, "보내기");
    await eventually(async () => {
      const { requests } = await shownInTheChat(chat);
      assert.equal(requests.length, count + 1);
    });
    await eventually(async () => {
      assert.ok(await isWhollySeen(chat, ".request:last-child .words"));
    });
  }
}

function placesOfTheField(chat: Page) {
  return Promise.all([
    boxIn(chat, "body > form textarea"),
    boxIn(chat, "body > form button"),
  ]);
}

test("chat: A long conversation", async () => {
  using server = await startAndConnect(saying("text"));
  const { chat } = await openWithAChat(running);
  await chat.setViewport({ width: 360, height: 640 });
  const places = await placesOfTheField(chat);
  await sendUntilItIsLong(chat);
  server.answers(saying("a".repeat(5_000)));
  await sendInTheChat(chat, "last");
  await eventually(async () => {
    const { log, answer } = await placesInTheLog(chat);
    assert.ok(answer.height > log.height);
    assert.ok(answer.y >= log.y && answer.y < log.y + 60);
  });
  assert.deepEqual(await placesOfTheField(chat), places);
});

test("chat: A long conversation is opened again", async () => {
  using _ = await startAndConnect(saying("text"));
  const { page, chat } = await openWithAChat(running);
  await chat.setViewport({ width: 360, height: 640 });
  await sendUntilItIsLong(chat);
  await untilTheChatTells(
    chat,
    Array.from({ length: 8 }, () => ({ text: "text" })),
  );
  await closeTheChat(chat);
  const again = await openTheChat(running, page);
  await eventually(async () => {
    assert.ok((await placesInTheLog(again)).isScrollable);
    assert.ok(await isWhollySeen(again, ".request:last-child .answer"));
  });
});

async function openWithAnAnswerOutOfSight() {
  const { letGo, until } = heldBack();
  const server = await startAndConnect(saying("text"));
  const { chat } = await openWithAChat(running);
  await chat.setViewport({ width: 360, height: 640 });
  await sendUntilItIsLong(chat);
  server.answers(
    answeringEach({
      earlier: until(saying("line\n".repeat(40))),
      later: working,
    }),
  );
  await sendInTheChat(chat, "earlier");
  await sendInTheChat(chat, "later");
  await eventually(async () => {
    const { requests } = await shownInTheChat(chat);
    assert.equal(requests.at(-1)?.words, "later");
  });
  await untilDrawn(chat);
  await chat.$eval(".log", (log) => log.scrollTo(0, 0));
  letGo();
  await chat.waitForSelector('::-p-aria([role="button"][name="새 답 보기"])');
  return { server, chat };
}

test("chat: An answer while the person reads what was said before", async () => {
  const { server, chat } = await openWithAnAnswerOutOfSight();
  using _ = server;
  const { scrolled, log } = await placesInTheLog(chat);
  assert.equal(scrolled, 0);
  const newer = await boxIn(chat, ".newer");
  const room = log.y + log.height - (newer.y + newer.height);
  assert.ok(room >= 0 && room < 40, `${room}`);
  await pressInTheChat(chat, "새 답 보기");
  await eventually(async () => {
    const { y } = await boxIn(chat, ".request:nth-last-child(2) .answer");
    assert.ok(y >= log.y && y < log.y + 60, `${y}`);
  });
  assert.equal(
    await chat.$eval(".newer", (button) => button.checkVisibility()),
    false,
  );
});

test("chat: The person scrolls to the answer", async () => {
  const { server, chat } = await openWithAnAnswerOutOfSight();
  using _ = server;
  await chat.mouse.move(180, 200);
  await eventually(async () => {
    await chat.mouse.wheel({ deltaY: 100 });
    await untilDrawn(chat);
    assert.ok(await isWhollySeen(chat, ".request:nth-last-child(2) .words"));
  });
  await chat.mouse.wheel({ deltaY: 100 });
  await eventually(async () => {
    assert.equal(
      await chat.$eval(".newer", (button) => button.checkVisibility()),
      false,
    );
  });
});

test("chat: An answer comes", async () => {
  using _ = await startAndConnect(saying("text"));
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "one");
  await untilTheChatTells(chat, [{ text: "text" }]);
  const log = await chat.$('::-p-aria([role="log"][name="대화"])');
  assert.ok(log);
  await chat.evaluate(() => {
    const elements = [...document.querySelectorAll(".log *")];
    Object.assign(globalThis, {
      isAsBefore: () => {
        const now = [...document.querySelectorAll(".log *")];
        return elements.every((element, index) => now[index] === element);
      },
      changedBefore: 0,
    });
    const [first] = elements;
    if (first === undefined) throw new Error("the log is empty");
    new MutationObserver((changes) => {
      Object.assign(globalThis, { changedBefore: changes.length });
    }).observe(first, { subtree: true, childList: true, characterData: true });
  });
  await sendInTheChat(chat, "two");
  await untilTheChatTells(chat, [
    { words: "one", text: "text" },
    { words: "two", text: "text" },
  ]);
  assert.equal(await chat.evaluate("isAsBefore()"), true);
  assert.equal(await chat.evaluate("changedBefore"), 0);
  assert.equal(await log.evaluate((element) => element.childElementCount), 2);
});

test("chat: Light and dark chat in a narrow window", async () => {
  using _ = await startAndConnect(answering({ kind: "failed", text: "text" }));
  const { page, chat } = await openWithAChat(running);
  await page.bringToFront();
  await click(page, "#part");
  await page.keyboard.type("a".repeat(200));
  await pressTheButton(page);
  await untilTheChatTells(chat, [{ sentence: failed }]);
  await pressInTheChat(chat, "보내기");
  await untilTheChatShows(chat, { sentence: "바꿀 내용을 적어 주세요" });
  await chat.setViewport({ width: 320, height: 640 });
  for (const mode of ["light", "dark"]) {
    await chat.emulateMediaFeatures([
      { name: "prefers-color-scheme", value: mode },
    ]);
    const { width, widest, background, texts } = await chat.evaluate(() => {
      const root = document.documentElement;
      const { backgroundColor } = getComputedStyle(root);
      const shown = [
        "h1",
        ".part",
        ".words",
        ".answer > p",
        ".text",
        "label",
        "textarea",
        "output",
        "button",
      ].flatMap((selector) => [...document.querySelectorAll(selector)]);
      const log = document.querySelector(".log");
      return {
        width: root.clientWidth,
        widest:
          root.scrollWidth + (log?.scrollWidth ?? 0) - (log?.clientWidth ?? 0),
        background: backgroundColor,
        texts: shown
          .filter((each) => each.checkVisibility())
          .map((each) => {
            const { color, backgroundColor: own } = getComputedStyle(each);
            const isClear = own === "rgba(0, 0, 0, 0)";
            return {
              text: each.textContent,
              color,
              behind: isClear ? backgroundColor : own,
            };
          }),
      };
    });
    assert.deepEqual({ width, widest }, { width: 320, widest: 320 });
    assert.equal(isLight(background), mode === "light");
    assert.ok(texts.length > 9);
    for (const { text, color, behind } of texts) {
      const contrast = contrastOf(color, behind);
      assert.ok(contrast >= 4.5, `${mode} ${text}: ${contrast}`);
    }
  }
});

test("chat: A low window", async () => {
  using _ = await startAndConnect(answering({ kind: "failed", text: "text" }));
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ sentence: failed }]);
  await chat.setViewport({ width: 320, height: 160 });
  for (const name of ["보내기", "새 대화", "대화", "다시 보내기", ""]) {
    await moveTheFocusTo(chat, name);
    await untilDrawn(chat);
    const { y, height } = await boxIn(chat, ":focus");
    const isAButton = (await shownInTheChat(chat)).focused === "button";
    const isSeen = isAButton
      ? y >= 0 && y + height <= 160
      : y < 160 && y + height > 0;
    assert.ok(isSeen, `${name}: ${y} and ${height}`);
  }
});

test("chat: The focus goes through the chat", async () => {
  using _ = await startAndConnect(answering({ kind: "failed", text: "text" }));
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ sentence: failed }]);
  for (const mode of ["light", "dark"]) {
    await chat.emulateMediaFeatures([
      { name: "prefers-color-scheme", value: mode },
    ]);
    for (const name of ["보내기", "새 대화", "대화", "다시 보내기", ""]) {
      await moveTheFocusTo(chat, name);
      const line = await chat.evaluate(() => {
        const focused = document.activeElement;
        if (focused === null) throw new Error("nothing has the focus");
        const style = getComputedStyle(focused);
        const reach =
          Number.parseFloat(style.outlineOffset) +
          Number.parseFloat(style.outlineWidth);
        const { left, top, right, bottom } = focused.getBoundingClientRect();
        const room = (
          focused.parentElement?.closest(".log") ?? document.documentElement
        ).getBoundingClientRect();
        return {
          style: style.outlineStyle,
          width: style.outlineWidth,
          color: style.outlineColor,
          background: getComputedStyle(document.documentElement)
            .backgroundColor,
          isWhole:
            left - reach >= room.left &&
            top - reach >= room.top &&
            right + reach <= room.right &&
            bottom + reach <= room.bottom,
        };
      });
      assert.equal(line.style, "solid");
      assert.equal(line.width, "2px");
      assert.ok(line.isWhole, `${name} is cut off`);
      const contrast = contrastOf(line.color, line.background);
      assert.ok(contrast >= 3, `${mode} ${name}: ${contrast}`);
    }
  }
});

test("chat: The extension is removed beside a chat", async () => {
  const removed = await startABrowserWithPebble();
  try {
    const page = await removed.open(twoParts);
    await page.setViewport(null);
    await pressTheActionIn(page, removed.extension);
    const widthBefore = await widthOf(page);
    const chat = await openTheChat(removed, page);
    await eventually(async () => {
      assert.ok((await widthOf(page)) < widthBefore);
    });
    await removed.browser.uninstallExtension(removed.extension.id);
    await eventually(async () => {
      assert.ok(chat.isClosed());
      assert.equal(await widthOf(page), widthBefore);
    });
  } finally {
    await removed.close();
  }
});

test("chat: The hint of a pebble that was removed", async () => {
  const removed = await startABrowserWithPebble();
  try {
    const page = await removed.open(twoParts);
    await pressTheActionIn(page, removed.extension);
    await removed.browser.uninstallExtension(removed.extension.id);
    await pressForTheChat(page);
    await untilTheHintSays(
      page,
      "pebble이 바뀌었어요. 페이지를 새로고침해 주세요",
    );
    assert.equal(
      removed.browser
        .targets()
        .some((target) => target.url().includes("chat.html")),
      false,
    );
    const again = await buttonOfPebble(page, "새로고침");
    await Promise.all([page.waitForNavigation(), again.click()]);
    assert.equal(await holdsPebble(page), false);
  } finally {
    await removed.close();
  }
});
