import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import { sendFromTheTooltip } from "pebble/test/asking-with-an-offer";
import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  openTheChat,
  openWithAChat,
  sendInTheChat,
  untilTheChatTells,
} from "pebble/test/chat-of-pebble";
import {
  change as changeOf,
  changing,
  draft,
  openWithADraft,
  red,
  redPart,
} from "pebble/test/draft-of-a-server";
import { connect, connectIn, disconnect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  click,
  eventually,
  holdsPebble,
  pageOf,
  pressTheActionIn,
  pressTheButton,
  shownIn,
  styleIn,
  workerOf,
} from "pebble/test/pebble-in-a-page";
import {
  assertNothingArrives,
  openAndSend,
  placeOfTheTabInFront,
  signInInTheNewTab,
  tabsWith,
  takeTheAccessBack,
  toldIn,
  turnOnAndPick,
  twoParts,
  untilATabWith,
  untilReceived,
  untilTheHintSays,
  untilTold,
  writeInTheField,
} from "pebble/test/sending-in-a-page";
import {
  answering,
  dropping,
  heldBack,
  signedInOr,
  silent,
  startAServer,
  working,
  writing,
} from "pebble/test/server-for-pebble";
import type { Reply, ServerForPebble } from "pebble/test/server-for-pebble";
import {
  inTheChat,
  inTheTooltip,
  untilShown,
} from "pebble/test/what-is-offered";
import { untilItLooks } from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const said = "서버가 답했어요";
const changed = "바꿨어요. 새로고침하면 보여요";
const notAllowed = "이 변경을 할 권한이 없어요";
const failed = "처리하지 못했어요. 잠시 뒤에 다시 보내 주세요";
const signedOut = "서버에 로그인되어 있지 않아요";
const sending = "보내는 중이에요";
const works = "서버가 작업하는 중이에요";
const stopped = "더 기다리지 않아요. 서버는 계속할 수 있어요";
const unreachable = "서버에 닿지 못했어요. 잠시 뒤에 다시 보내 주세요";
const unreadable = "서버의 답을 읽지 못했어요. 잠시 뒤에 다시 보내 주세요";
const askingOn = "답을 받지 못했어요. 계속 확인하고 있어요";
const withoutAServer = "연결된 서버가 없어서 보내지 못했어요";
const withoutAccess = "서버 접근이 꺼져 있어요";
const disconnected = "보낸 서버와 연결이 끊겨서 더 확인하지 못해요";
const replaced = "pebble이 바뀌었어요. 페이지를 새로고침해 주세요";

const late = "서버가 제때 답하지 않았어요. 잠시 뒤에 다시 보내 주세요";

const hintToPoint = "바꿀 곳을 눌러 주세요";
const hintToWait = "서버가 작업하는 중이에요";
const hintOfAnEnd = "보낸 결과가 나왔어요. 아무 곳이나 누르면 보여요";

const nothingTold = {
  sentence: "",
  text: "",
  words: "",
  act: "보내기",
  isWaiting: false,
};

const change = answering({ kind: "changed" });

async function startAndConnect(...replies: Reply[]) {
  const server = await startAServer();
  server.answers(...replies);
  await connect(running, server.address);
  return server;
}

async function openTheOptionsFrom(page: Page) {
  await pressTheButton(page);
  return untilATabWith(running, "/options.html");
}

async function signInFrom(page: Page) {
  await pressTheButton(page);
  return signInInTheNewTab(running);
}

test("answers: The server said something", async () => {
  using server = await startAndConnect(
    answering({ kind: "said", text: "one\ntwo" }),
  );
  const page = await openAndSend(running);
  await untilTold(page, { ...nothingTold, sentence: said, text: "one\ntwo" });
  assert.equal(
    (await styleIn(page, ".text"))["white-space-collapse"],
    "preserve",
  );
  assert.equal((await page.$$('::-p-aria([role="status"])')).length, 2);
  await writeInTheField(page, "new");
  await pressTheButton(page);
  await untilReceived(server, 2);
  const [first, second] = server.sendings();
  assert.equal(second?.words, "new");
  assert.notEqual(second.id, first?.id);
});

test("answers: The server changed the page", async () => {
  using _ = await startAndConnect(answering({ kind: "changed", text: "text" }));
  await untilTold(await openAndSend(running), {
    sentence: changed,
    text: "text",
    words: "",
    isWaiting: false,
  });
});

test("answers: A press on the button of a changed page", async () => {
  using _ = await startAndConnect(change);
  const page = await openAndSend(running);
  await page.evaluate("var isTheFirst = true");
  await untilTold(page, { sentence: changed, act: "새로고침" });
  await pause(1_000);
  assert.equal(await page.evaluate("isTheFirst"), true);
  await Promise.all([page.waitForNavigation(), pressTheButton(page)]);
  assert.equal(await page.evaluate("typeof isTheFirst"), "undefined");
  assert.equal(await holdsPebble(page), false);
});

test("answers: New words in place of the loading", async () => {
  using server = await startAndConnect(change);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: changed });
  await writeInTheField(page, "new");
  await untilTold(page, { ...nothingTold, words: "new" });
  await pressTheButton(page);
  await untilReceived(server, 2);
  assert.equal(server.sendings()[1]?.words, "new");
});

test("answers: The person went on to another page", async () => {
  using _ = await startAndConnect(working, change);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await page.goto(running.addressOf(twoParts));
  await turnOnAndPick(running, page);
  await untilTold(page, {
    ...nothingTold,
    sentence: "바꿨어요. 보낸 페이지를 열면 보여요",
  });
});

async function assertThatTheWordsStayAfter(kind: string, sentence: string) {
  using server = await startAndConnect();
  for (const text of ["text", undefined]) {
    server.answers(answering({ kind, text }));
    await untilTold(await openAndSend(running), {
      sentence,
      text: text ?? "",
      words: "words",
      act: "보내기",
      isWaiting: false,
    });
  }
}

test("answers: The person may not do this", () =>
  assertThatTheWordsStayAfter("not-allowed", notAllowed));

test("answers: The server could not do it", () =>
  assertThatTheWordsStayAfter("failed", failed));

test("answers: A text that holds markup", async () => {
  using server = await startAndConnect();
  const text = `<img src="${server.address}/image"><script>document.title = "run"</script>\n${server.address}/link`;
  server.answers(answering({ kind: "said", text }));
  const page = await openAndSend(running);
  await untilTold(page, { text });
  assert.equal((await shownIn(page))?.elementsOfTheText, 0);
  assert.equal(await page.title(), "page");
  assert.deepEqual(server.visited, []);
});

async function placesInTheTooltip(page: Page) {
  const shown = await shownIn(page);
  assert.ok(shown?.tooltip && shown.field && shown.button);
  const { x, y } = shown.tooltip;
  return [shown.field, shown.button].map((box) => ({
    ...box,
    x: box.x - x,
    y: box.y - y,
  }));
}

test("answers: A text of 5,000 characters", async () => {
  using _ = await startAndConnect(
    answering({ kind: "said", text: "a".repeat(5_000) }),
  );
  const page = await running.open(twoParts);
  await page.setViewport({ width: 320, height: 640 });
  await turnOnAndPick(running, page);
  const places = await placesInTheTooltip(page);
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTold(page, { sentence: said });
  assert.deepEqual(await placesInTheTooltip(page), places);

  const shown = await shownIn(page);
  assert.ok(shown?.tooltip && shown.button && shown.boxOfTheText);
  const { x, y, width, height } = shown.tooltip;
  assert.ok(x >= 0 && x + width <= 320 && y >= 0 && y + height <= 640);
  assert.equal(shown.boxOfTheText.height, 160);
  assert.ok(shown.boxOfTheText.y >= shown.button.y + shown.button.height);
  assert.equal(shown.scrolledInTheText, 0);
  await page.keyboard.press("Tab");
  assert.equal((await shownIn(page))?.focused, "div");
  await page.keyboard.press("ArrowDown");
  await eventually(async () => {
    const { scrolledInTheText = 0 } = (await shownIn(page)) ?? {};
    assert.ok(scrolledInTheText > 0, "the text was not scrolled");
  });
});

test("answers: A change that takes several questions", async () => {
  const { letGo, until } = heldBack();
  using server = await startAndConnect(
    until(working),
    working,
    working,
    change,
  );
  const page = await openAndSend(running);
  const assertThatItGoesOn = async (sentence: string) => {
    const told = {
      sentence,
      text: "",
      words: "words",
      act: "그만 기다리기",
      isWaiting: true,
    };
    await untilTold(page, told);
    await writeInTheField(page, "!");
    assert.deepEqual(await toldIn(page), told);
  };
  await assertThatItGoesOn(sending);
  letGo();
  await untilTold(page, { sentence: works });
  await assertThatItGoesOn(works);
  await untilTold(page, { sentence: changed, isWaiting: false });

  const [first] = server.sendings();
  assert.equal(server.sendings().length, 1);
  assert.deepEqual(
    server.questions().map(({ path }) => path),
    Array.from({ length: 3 }, () => `/pebble/v1/requests/${first?.id}`),
  );
  for (const [index, { at }] of server.received.entries()) {
    if (index === 0) continue;
    const pauseBefore = at - (server.received[index - 1]?.answeredAt ?? 0);
    assert.ok(pauseBefore >= 2_000 && pauseBefore < 10_000, `${pauseBefore}`);
  }
});

test("answers: The person looks at the page while the server works", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(
    running,
    "words",
    pageOf(
      '<p id="part">part</p><p id="other" style="margin-top: 900px">other</p><div style="height: 2000px"></div>',
    ),
  );
  await untilTold(page, { sentence: works });
  await page.mouse.move(800, 400);
  await page.mouse.wheel({ deltaY: 600 });
  await eventually(async () => {
    assert.equal(await page.evaluate(() => scrollY), 600);
  });
  await click(page, "#other");
  await assertPicked(page, "#other");
  await untilTold(page, { sentence: works, words: "words", isWaiting: true });
  server.answers(change);
  await untilTold(page, { sentence: changed });
  await assertPicked(page, "#other");
});

test("answers: A double click and a key held down", async () => {
  using server = await startAndConnect(working);
  const pressed = await running.open(twoParts);
  await turnOnAndPick(running, pressed);
  await pressed.keyboard.type("double click");
  await pressTheButton(pressed, 2);
  await untilTold(pressed, { sentence: works, isWaiting: true });

  const held = await running.open(twoParts);
  await turnOnAndPick(running, held);
  await held.keyboard.type("key");
  await held.keyboard.press("Tab");
  for (let times = 0; times < 5; times += 1) await held.keyboard.down("Enter");
  await held.keyboard.up("Enter");
  await untilTold(held, { sentence: works, isWaiting: true });
  assert.deepEqual(
    server.sendings().map(({ words }) => words),
    ["double click", "key"],
  );
});

test("answers: A double click on another button", async () => {
  using server = await startAndConnect(working);
  const first = await openAndSend(running);
  await untilTold(first, { sentence: works });
  await pressTheButton(first, 2);
  await untilTold(first, { sentence: stopped });
  await assertNothingArrives(server);
  assert.equal(server.sendings().length, 1);
  assert.equal((await toldIn(first)).sentence, stopped);

  server.answers(signedInOr(server, silent));
  const second = await openAndSend(running);
  await untilTold(second, { act: "로그인" });
  await pressTheButton(second, 2);
  await (await untilATabWith(running, "/login")).waitForSelector("button");
  await pause(500);
  const tabs = await tabsWith(running, "/login");
  assert.equal(tabs.length, 1);
  await Promise.all(tabs.map((tab) => tab.close()));
});

test("answers: A server that never ends", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works, act: "그만 기다리기" });
  await untilReceived(server, 3);
  await pressTheButton(page);
  await untilTold(page, {
    sentence: stopped,
    words: "words",
    act: "보내기",
    isWaiting: false,
  });
  await assertNothingArrives(server);
  await writeInTheField(page, "!");
  await pressTheButton(page);
  await untilTold(page, { sentence: works });
  const [first, second] = server.sendings();
  assert.equal(second?.words, "words!");
  assert.notEqual(second.id, first?.id);
});

const drawn = "바꿨어요";

test("answers: A draft with the answer", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  const kept = draft([changeOf([redPart])], { revision: 2 });
  const elsewhere = `${server.address}/preview` as const;
  server.answers(
    changing(kept, { text: "first", see: page.url() }),
    changing(kept, { text: "second", see: elsewhere }),
  );
  await sendFromTheTooltip(page);
  const ofTheFirst = {
    sentence: drawn,
    text: "first",
    host: "",
    seeing: "",
  };
  await untilShown(inTheTooltip(page), { ...ofTheFirst, acts: "보내기" });
  assert.equal((await toldIn(page)).words, "");
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "more");
  const assertInTheChat = async () => {
    await untilShown(inTheChat(chat, 0), { ...ofTheFirst, acts: "" });
    await untilShown(inTheChat(chat, 1), {
      sentence: drawn,
      text: "second",
      acts: "",
      seeing: "새 탭에서 보기",
    });
  };
  await assertInTheChat();
  await page.goto(running.addressOf(twoParts));
  await pause(500);
  await assertInTheChat();
});

test("answers: A draft of another shape", async () => {
  using shop = await openWithADraft(running, draft([changeOf([redPart])]));
  const { server, page } = shop;
  await untilItLooks(page, "#part", { color: red });
  const kept = { revision: 2, changes: "none", talks: [] };
  server.answers(
    answering({ kind: "said", text: "first", kept }),
    changing(kept, { text: "second" }),
  );
  const unreadableDraft = "서버가 보낸 변경을 읽지 못했어요";
  await sendFromTheTooltip(page);
  await untilTold(page, { sentence: said, text: "first" });
  await untilTheHintSays(page, unreadableDraft);
  await writeInTheField(page, "more");
  await pressTheButton(page);
  await untilTold(page, { sentence: drawn, text: "second", act: "보내기" });
  await untilTheHintSays(page, unreadableDraft);
  await untilItLooks(page, "#part", { color: red });
});

test("answers: Escape while the server works", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await page.keyboard.press("Escape");
  await untilTheHintSays(page, hintToWait);
  server.answers(answering({ kind: "failed" }));
  await untilTheHintSays(page, hintOfAnEnd);
  await click(page, "#other");
  await untilTold(page, { sentence: failed, words: "words" });
});

test("answers: Escape before words that do not arrive", async () => {
  const { letGo, until } = heldBack();
  using server = await startAndConnect(until(dropping));
  const page = await openAndSend(running);
  await untilReceived(server, 1);
  await page.keyboard.press("Escape");
  letGo();
  await untilTheHintSays(page, hintOfAnEnd);
  await click(page, "#part");
  await untilTold(page, { sentence: unreachable, words: "words" });
});

test("answers: A pick after the answer was seen", async () => {
  using _ = await startAndConnect(answering({ kind: "said", text: "text" }));
  const page = await openAndSend(running);
  await untilTold(page, { sentence: said });
  await page.keyboard.press("Escape");
  await untilTheHintSays(page, hintToPoint);
  await click(page, "#part");
  assert.deepEqual(await toldIn(page), nothingTold);
});

test("answers: The server ends while the page is loaded again", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await page.reload();
  server.answers(change);
  const other = await running.open(twoParts);
  await turnOnAndPick(running, other);
  assert.deepEqual(await toldIn(other), nothingTold);
  await turnOnAndPick(running, page);
  await untilTold(page, { sentence: changed, words: "" });
  assert.equal(server.sendings().length, 1);
  await other.bringToFront();
  assert.deepEqual(await toldIn(other), nothingTold);
});

test("answers: pebble is turned off and on while the server works", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await pressTheActionIn(page, running.extension);
  await assertNothingArrives(server);
  await turnOnAndPick(running, page);
  await untilTold(page, { sentence: works, words: "words", isWaiting: true });
});

test("answers: The page is loaded again after the end was shown", async () => {
  using _ = await startAndConnect(change);
  const page = await openAndSend(running);
  await untilTold(page, { act: "새로고침" });
  await Promise.all([page.waitForNavigation(), pressTheButton(page)]);
  await pressTheActionIn(page, running.extension);
  await pause(500);
  await untilTheHintSays(page, hintToPoint);
  await click(page, "#part");
  assert.deepEqual(await toldIn(page), nothingTold);
});

test("answers: The page is loaded again before the first answer", async () => {
  const { letGo, until } = heldBack();
  using server = await startAndConnect(until(change));
  const page = await openAndSend(running);
  await untilReceived(server, 1);
  await page.reload();
  await pressTheActionIn(page, running.extension);
  await untilTheHintSays(page, hintToWait);
  letGo();
  await untilTheHintSays(page, hintOfAnEnd);
  await click(page, "#part");
  await untilTold(page, { sentence: changed });
  assert.equal(new Set(server.sendings().map(({ id }) => id)).size, 1);
});

test("answers: Chrome ends the worker of the extension", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  const worker = await workerOf(running.extension);
  await worker.close();
  const { length } = server.received;
  await untilReceived(server, length + 1);
  server.answers(change);
  await untilTold(page, { sentence: changed });
});

test("answers: The person signs in and sends again", async () => {
  using server = await startAndConnect();
  server.answers(signedInOr(server, answering({ kind: "said", text: "text" })));
  const page = await running.open(twoParts);
  await running.open(twoParts);
  await running.open(twoParts);
  await turnOnAndPick(running, page);
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilTold(page, {
    sentence: signedOut,
    words: "words",
    act: "로그인",
    isWaiting: false,
  });
  const place = await placeOfTheTabInFront(running);
  const tab = await signInFrom(page);
  assert.equal(await placeOfTheTabInFront(running), place + 1);
  await tab.close();
  await untilTold(page, {
    sentence: "로그인한 뒤에 다시 보내 주세요",
    words: "words",
    act: "보내기",
  });
  await pressTheButton(page);
  await untilTold(page, { sentence: said, text: "text" });
  const [first, second] = server.sendings();
  assert.deepEqual(second, first);
  assert.ok(server.received[1]?.headers.cookie?.includes(server.cookie));
});

test("answers: A sign-in at another origin", async () => {
  using _ = await startAndConnect(
    answering({ kind: "signed-out", signIn: "https://example.com/login" }),
  );
  const page = await openAndSend(running);
  const { length } = await running.browser.pages();
  await untilTold(page, { sentence: unreadable, act: "보내기" });
  await pause(500);
  assert.equal((await running.browser.pages()).length, length);
});

test("answers: A session that ends in the middle", async () => {
  using server = await startAndConnect();
  server.answers(working, signedInOr(server, change));
  const page = await openAndSend(running);
  await untilTold(page, { sentence: signedOut, act: "로그인" });
  await (await signInFrom(page)).close();
  await untilTold(page, { sentence: changed });
  assert.equal(server.sendings().length, 1);
});

test("answers: The sign-in is opened while pebble goes on asking", async () => {
  using server = await startAndConnect();
  server.answers(working, signedInOr(server, change));
  const page = await openAndSend(running);
  await untilTold(page, { sentence: signedOut, act: "로그인" });
  await pressTheButton(page);
  await (await untilATabWith(running, "/login")).close();
  await untilReceived(server, server.received.length + 1);
  await untilTold(page, { sentence: signedOut, act: "로그인" });
});

test("answers: The server works for the chat", async () => {
  using server = await startAndConnect(working);
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "in the chat");
  await untilTheChatTells(chat, [{ sentence: works }]);
  await page.bringToFront();
  await untilTheHintSays(page, hintToPoint);
  await click(page, "#part");
  assert.deepEqual(await toldIn(page), nothingTold);
  await page.keyboard.type("about the part");
  await pressTheButton(page);
  await untilTold(page, { sentence: works });
  assert.deepEqual(
    server.bodiesOfTheSendings().map(({ words }) => words),
    ["in the chat", "about the part"],
  );
});

test("answers: The person does not sign in again", async () => {
  using server = await startAndConnect();
  server.answers(working, signedInOr(server, change));
  const page = await openAndSend(running);
  await untilTold(page, { sentence: signedOut, act: "로그인" });
  await writeInTheField(page, "!");
  await untilTold(page, { ...nothingTold, words: "words!" });
  await assertNothingArrives(server);
  assert.deepEqual(await toldIn(page), { ...nothingTold, words: "words!" });
});

test("answers: No server at the address", async () => {
  const server = await startAndConnect();
  server.close();
  await untilTold(await openAndSend(running), {
    sentence: unreachable,
    words: "words",
    act: "보내기",
    isWaiting: false,
  });
});

test("answers: A server that does not answer", async () => {
  using server = await startAndConnect(silent);
  const page = await openAndSend(running);
  await untilReceived(server, 1);
  const [received] = server.received;
  assert.ok(received);
  const { at } = received;
  await pause(at + 19_000 - performance.now());
  assert.equal((await toldIn(page)).sentence, sending);
  await untilTold(page, {
    sentence: late,
    words: "words",
    act: "보내기",
    isWaiting: false,
  });
  const waited = performance.now() - at;
  assert.ok(waited >= 19_500 && waited < 30_000, `${waited}`);
});

test("answers: Answers outside the protocol", async () => {
  using server = await startAndConnect(
    writing("<!doctype html><p>page</p>"),
    writing(""),
    answering({ kind: "thought", text: "text" }),
    answering({ kind: "said" }),
    answering({ kind: "said", text: " \n" }),
    answering({ kind: "said", text: "a".repeat(10_001) }),
  );
  const page = await openAndSend(running);
  for (const count of [1, 2, 3, 4, 5, 6]) {
    await untilReceived(server, count);
    await untilTold(page, {
      sentence: unreadable,
      text: "",
      words: "words",
      act: "보내기",
      isWaiting: false,
    });
    await pressTheButton(page);
  }
});

test("answers: An answer with more than the protocol holds", async () => {
  using _ = await startAndConnect(
    answering({ kind: "said", text: "text", more: { field: 1 } }, 500),
  );
  await untilTold(await openAndSend(running), { sentence: said, text: "text" });
});

test("answers: A question that fails", async () => {
  using server = await startAndConnect(
    working,
    dropping,
    writing("<p>page</p>"),
    change,
  );
  const page = await openAndSend(running);
  await untilTold(page, {
    sentence: askingOn,
    words: "words",
    act: "그만 기다리기",
    isWaiting: true,
  });
  await untilReceived(server, 3);
  await untilTold(page, { sentence: askingOn });
  await untilTold(page, { sentence: changed });
  assert.equal(server.received.length, 4);
});

test("answers: A server is connected after the words were written", async () => {
  using server = await startAServer();
  server.answers(working);
  await disconnect(running);
  const page = await openAndSend(running);
  await untilTold(page, {
    sentence: withoutAServer,
    words: "words",
    act: "서버 연결",
  });
  const options = await openTheOptionsFrom(page);
  await connectIn(options, server.address);
  await options.close();
  await untilTold(page, {
    sentence: "서버를 연결한 뒤에 다시 보내 주세요",
    words: "words",
    act: "보내기",
  });
  await pressTheButton(page);
  await untilTold(page, { sentence: works });
  assert.equal(server.sendings()[0]?.words, "words");
});

test("answers: The access was taken back", async () => {
  using server = await startAndConnect(working);
  await takeTheAccessBack(running, server);
  await untilTold(await openAndSend(running), {
    sentence: withoutAccess,
    words: "words",
    act: "서버 연결",
    isWaiting: false,
  });
  assert.equal(server.received.length, 0);
});

test("answers: The access is taken back while the server works", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await takeTheAccessBack(running, server);
  await untilTold(page, {
    sentence: withoutAccess,
    words: "words",
    act: "서버 연결",
  });
  await assertNothingArrives(server);
  const options = await openTheOptionsFrom(page);
  await untilTold(page, { sentence: withoutAccess, act: "서버 연결" });
  server.answers(change);
  await connectIn(options, server.address);
  await options.close();
  await untilTold(page, { sentence: changed });
});

async function assertThatTheRequestIsDropped(
  page: Page,
  ...servers: ServerForPebble[]
) {
  await untilTold(page, {
    sentence: disconnected,
    words: "words",
    act: "보내기",
    isWaiting: false,
  });
  await assertNothingArrives(...servers);
}

test("answers: Another server while the first works", async () => {
  using first = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  using second = await startAndConnect(working);
  await assertThatTheRequestIsDropped(page, first, second);
  assert.equal(second.received.length, 0);
});

test("answers: No server any more while it works", async () => {
  using server = await startAndConnect(working);
  const page = await openAndSend(running);
  await untilTold(page, { sentence: works });
  await disconnect(running);
  await assertThatTheRequestIsDropped(page, server);
});

test("answers: The extension is removed while a tooltip stands", async () => {
  const removed = await startABrowserWithPebble();
  try {
    const page = await removed.open(twoParts);
    await turnOnAndPick(removed, page);
    await page.keyboard.type("words");
    await removed.browser.uninstallExtension(removed.extension.id);
    await pressTheButton(page);
    await untilTold(page, {
      sentence: replaced,
      words: "words",
      act: "새로고침",
      isWaiting: false,
    });
    await Promise.all([page.waitForNavigation(), pressTheButton(page)]);
    assert.equal(await holdsPebble(page), false);
  } finally {
    await removed.close();
  }
});

test("answers: The extension is removed while the server works", async () => {
  const removed = await startABrowserWithPebble();
  using server = await startAServer();
  server.answers(working);
  try {
    await connect(removed, server.address);
    const page = await openAndSend(removed);
    await untilTold(page, { sentence: works });
    await removed.browser.uninstallExtension(removed.extension.id);
    await untilTold(page, {
      sentence: replaced,
      words: "words",
      act: "새로고침",
      isWaiting: false,
    });
  } finally {
    await removed.close();
  }
});
