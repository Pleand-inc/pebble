import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import {
  noOffer,
  offer,
  offering,
  openInBoth,
  openings,
  pressedOffer,
  sendFromTheTooltip,
  shownOffer,
  startAndConnect,
} from "pebble/test/asking-with-an-offer";
import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  openWithAChat,
  pressInTheChat,
  sendInTheChat,
  shownInTheChat,
  untilTheChatShows,
  untilTheChatTells,
  writeInTheChat,
} from "pebble/test/chat-of-pebble";
import { connect, connectIn, disconnect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  heardIn,
  listeningTo,
  pageOf,
  workerOf,
} from "pebble/test/pebble-in-a-page";
import {
  assertNothingArrives,
  openAndSend,
  signInInTheNewTab,
  takeTheAccessBack,
  toldIn,
  turnOnAndPick,
  twoParts,
  untilATabWith,
  untilReceived,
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
import {
  boxAt,
  buttonOfTheOffer,
  elementAt,
  inTheChat,
  inTheTooltip,
  keysThatPress,
  pressAsSoonAsItIsShown,
  pressTheAct,
  pressTheOffer,
  pressTheOfferByKey,
  untilRested,
  untilShown,
} from "pebble/test/what-is-offered";
import type { Place } from "pebble/test/what-is-offered";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const refusedPress =
  "버튼이 움직였거나 가려져 있어서 보내지 않았어요. 다시 눌러 주세요";
const said = "서버가 답했어요";
const works = "서버가 작업하는 중이에요";
const changed = "바꿨어요. 새로고침하면 보여요";
const unreachable = "서버에 닿지 못했어요. 잠시 뒤에 다시 눌러 주세요";
const unreadable = "서버의 답을 읽지 못했어요. 잠시 뒤에 다시 눌러 주세요";
const askedByThePress = "누른 버튼: 쇼핑몰에 반영";

const done = answering({ kind: "said", text: "done" });

test("offers: A press in the tooltip", async () => {
  const held = heldBack();
  const atWork = heldBack();
  using server = await startAndConnect(
    running,
    offering,
    held.until(working),
    atWork.until(answering({ kind: "changed" })),
  );
  const { page, chat, places } = await openInBoth(running);
  const tooltip = inTheTooltip(page);
  await pressTheOffer(tooltip);
  await untilShown(tooltip, { ...noOffer, sentence: "보내는 중이에요" });
  held.letGo();
  for (const place of places)
    await untilShown(place, { sentence: works, acts: "그만 기다리기" });
  atWork.letGo();
  for (const place of places)
    await untilShown(place, { sentence: changed, acts: "새로고침" });
  await untilShown(inTheChat(chat), { asked: askedByThePress });

  const [words] = server.sendings();
  const [press] = server.presses();
  assert.ok(words && press);
  const [{ conversation } = { conversation: "" }] =
    server.bodiesOfTheSendings();
  assert.deepEqual(press, {
    id: press.id,
    conversation,
    page: words.page,
    accepts: offer.id,
  });
  assert.notEqual(press.id, words.id);
  assert.equal(server.presses().length, 1);
});

test("offers: A press in the chat", async () => {
  const next = { id: "next", label: "한 번 더", text: "다시 바꿔요" };
  using server = await startAndConnect(
    running,
    answeringEach({
      words: offering,
      [offer.id]: answering({ kind: "said", text: "one", offer: next }),
      next: answering({ kind: "said", text: "two" }),
    }),
  );
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await pressTheOffer(inTheChat(chat));
  await untilTheChatTells(chat, [{}, { words: askedByThePress, text: "one" }]);
  await pressTheOffer(inTheChat(chat));
  await untilTheChatTells(chat, [
    { words: "words", text: "text" },
    { words: askedByThePress, text: "one" },
    { words: "누른 버튼: 한 번 더", text: "two" },
  ]);
  const [words] = server.bodiesOfTheSendings();
  assert.ok(words);
  const { conversation, page } = words;
  assert.partialDeepStrictEqual(server.presses(), [
    { conversation, page, accepts: offer.id },
    { conversation, page, accepts: "next" },
  ]);
});

test("offers: An offer after words that could not be done", async () => {
  for (const end of [
    [answering({ kind: "failed", offer }), answering({ kind: "changed" })],
    [done],
  ]) {
    using _ = await startAndConnect(
      running,
      answering({ kind: "failed", offer }),
      ...end,
    );
    const page = await openAndSend(running);
    for (const [index] of end.entries()) {
      await untilTold(page, {
        words: "words",
        sentence:
          index === 0
            ? "처리하지 못했어요. 잠시 뒤에 다시 보내 주세요"
            : "처리하지 못했어요",
      });
      await pressTheOffer(inTheTooltip(page));
    }
    await untilTold(page, { words: "" });
  }
});

test("offers: A press beside words that are being written", async () => {
  using _ = await startAndConnect(running, offering, done);
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await writeInTheChat(chat, "more words");
  await pressTheOffer(inTheChat(chat));
  await untilShown(inTheChat(chat), { text: "done" });
  await untilTheChatShows(chat, { written: "more words" });
});

test("offers: The answer arrives under the pointer", async () => {
  for (const open of openings) {
    using server = await startAndConnect(running, offering, done);
    const { place } = await open(running);
    await pressAsSoonAsItIsShown(place);
    await untilShown(place, { ...shownOffer, refusedPress });
    await untilReceived(server, 1);
    await pressTheOffer(place);
    await untilShown(place, { text: "done", refusedPress: "" });
    assert.equal(server.presses().length, 1);
  }
});

const movingPart = pageOf(
  '<p id="part">part</p>',
  "",
  `
  var moves = true;
  const part = document.querySelector("#part");
  const move = (now) => {
    if (moves) part.style.marginTop = Math.round(now / 40) % 10 + "px";
    requestAnimationFrame(move);
  };
  requestAnimationFrame(move);
  `,
);

test("offers: The page moves the tooltip", async () => {
  using server = await startAndConnect(running, offering, done);
  const page = await running.open(movingPart);
  await page.evaluate("moves = false");
  await turnOnAndPick(running, page);
  await page.keyboard.type("words");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const place = inTheTooltip(page);
  await untilShown(place, shownOffer);
  await page.evaluate("moves = true");
  await pressTheOffer(place);
  await untilShown(place, { refusedPress });
  await pressTheOfferByKey(place, "Enter");
  await untilShown(place, { refusedPress });
  assert.equal(server.presses().length, 0);
  await page.evaluate("moves = false");
  await pressTheOffer(place);
  await untilShown(place, { text: "done" });
  assert.equal(server.presses().length, 1);
});

test("offers: The page covers the tooltip", async () => {
  for (const covered of [".tooltip", ".what-it-does"]) {
    using server = await startAndConnect(running, offering, done);
    const page = await openAndSend(running);
    const place = inTheTooltip(page);
    await untilShown(place, shownOffer);
    const box = await boxAt(place, covered === ".tooltip" ? ".offer" : covered);
    await page.evaluate(({ x, y, width, height }) => {
      const cover = document.createElement("div");
      cover.id = "cover";
      cover.popover = "manual";
      cover.style = `position: fixed; box-sizing: border-box; inset: auto; margin: 0; border: 0; padding: 0; pointer-events: none; left: ${x}px; top: ${y}px; width: ${width}px; height: ${height}px`;
      document.body.append(cover);
      cover.showPopover();
    }, box);
    await pressTheOffer(place);
    await untilShown(place, { refusedPress });
    assert.equal(server.presses().length, 0);
    await page.evaluate(() => document.querySelector("#cover")?.remove());
    await pressTheOffer(place);
    await untilShown(place, { text: "done" });
    assert.equal(server.presses().length, 1);
  }
});

async function fieldOf({ holder, page }: Place) {
  const inside = await (await holder()).$("textarea");
  const field = inside ?? (await page.$("textarea"));
  assert.ok(field);
  return field;
}

test("offers: A key held down from the field to the button", async () => {
  for (const key of keysThatPress)
    for (const open of openings) {
      const held = heldBack();
      using server = await startAndConnect(running, held.until(offering), done);
      const { place } = await open(running);
      const { keyboard } = place.page;
      await untilReceived(server, 1);
      const field = await fieldOf(place);
      await field.focus();
      await keyboard.down(key);
      held.letGo();
      await untilShown(place, shownOffer);
      assert.equal(
        await field.evaluate((element) => element.matches(":focus")),
        true,
      );
      await (await elementAt(place, buttonOfTheOffer)).focus();
      await untilRested(place);
      for (let times = 0; times < 5; times += 1) await keyboard.down(key);
      await keyboard.up(key);
      await pause(500);
      assert.equal(server.presses().length, 0);
      await pressTheOfferByKey(place, key);
      await untilShown(place, { text: "done" });
      assert.equal(server.presses().length, 1);
    }
});

const listening = pageOf(
  '<p id="part">part</p>',
  "p { height: 90vh }",
  listeningTo("pointerdown mousedown pointerup mouseup click", "window"),
);

test("offers: A double press of an offer", async () => {
  const presses = [
    (place: Place) => pressTheOffer(place, 2),
    async (place: Place) => {
      await pressTheOfferByKey(place, "Enter");
      await place.page.keyboard.press("Enter");
    },
  ];
  for (const press of presses) {
    using server = await startAndConnect(running, offering, silent);
    const page = await openAndSend(running, "words", listening);
    await press(inTheTooltip(page));
    await untilReceived(server, 2);
    await pause(500);
    await untilTold(page, { sentence: "보내는 중이에요", isWaiting: true });
    await assertPicked(page, "#part");
    assert.deepEqual(await heardIn(page), []);

    server.answers(offering, silent);
    const { chat } = await openWithAChat(running);
    await sendInTheChat(chat, "words");
    await press(inTheChat(chat));
    await untilTheChatTells(chat, [{}, { isWaiting: true }]);
    await pause(500);
    assert.equal(server.presses().length, 2);
    assert.equal((await shownInTheChat(chat)).requests.length, 2);
  }
});

test("offers: The second press of a double click alone", async () => {
  for (const open of openings) {
    using server = await startAndConnect(running, offering, done);
    const { place } = await open(running);
    await untilRested(place);
    const { x, y, width, height } = await boxAt(place, buttonOfTheOffer);
    const session = await place.page.createCDPSession();
    for (const type of ["mousePressed", "mouseReleased"] as const)
      await session.send("Input.dispatchMouseEvent", {
        type,
        x: x + width / 2,
        y: y + height / 2,
        button: "left",
        clickCount: 2,
      });
    await pause(500);
    assert.equal(server.presses().length, 0);
    await untilShown(place, { ...shownOffer, refusedPress: "" });
  }
});

test("offers: A page that presses for the person", async () => {
  using server = await startAndConnect(running, offering, done);
  const page = await openAndSend(running);
  const place = inTheTooltip(page);
  await untilRested(place);
  await page.evaluate(
    ({ x, y, width, height }) => {
      const at = {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: x + width / 2,
        clientY: y + height / 2,
        detail: 1,
      };
      for (const element of document.querySelectorAll("*")) {
        element.dispatchEvent(new PointerEvent("pointerdown", at));
        element.dispatchEvent(new MouseEvent("mousedown", at));
        for (const key of ["Enter", " "])
          for (const kind of ["keydown", "keyup"])
            element.dispatchEvent(new KeyboardEvent(kind, { ...at, key }));
        element.dispatchEvent(new MouseEvent("click", at));
        element.dispatchEvent(new SubmitEvent("submit", at));
      }
    },
    await boxAt(place, buttonOfTheOffer),
  );
  await assertNothingArrives(server);
  assert.equal(server.presses().length, 0);
});

test("offers: The page is loaded again while a press is on its way", async () => {
  const held = heldBack();
  using server = await startAndConnect(
    running,
    offering,
    held.until(answering({ kind: "changed" })),
  );
  const page = await openAndSend(running);
  await pressTheOffer(inTheTooltip(page));
  await untilReceived(server, 2);
  await page.reload();
  await turnOnAndPick(running, page);
  held.letGo();
  await untilTold(page, { sentence: changed });
  assert.equal(server.received.length, 2);
});

test("offers: Chrome ends the worker while a press is on its way", async () => {
  using server = await startAndConnect(running, offering, silent);
  const { page, places } = await openInBoth(running);
  await pressTheOffer(inTheTooltip(page));
  await untilReceived(server, 2);
  const worker = await workerOf(running.extension);
  await worker.close();
  await pause(5_000);
  for (const place of places)
    await untilShown(place, { ...shownOffer, sentence: unreachable });
  assert.equal(server.received.length, 2);
});

test("offers: One offer in the tooltip and in the chat", async () => {
  using server = await startAndConnect(
    running,
    answeringEach({ words: offering, [offer.id]: done }),
  );
  const { page, chat } = await openInBoth(running);
  const tooltip = inTheTooltip(page);
  await untilShown(tooltip, shownOffer);
  await pressTheOffer(inTheChat(chat));
  await untilShown(inTheChat(chat), { text: "done" });
  await pressTheOffer(tooltip);
  await untilShown(tooltip, {
    ...noOffer,
    sentence: "채팅에서 이미 눌렀어요",
    acts: "보내기",
  });
  await sendFromTheTooltip(page);
  await pressTheOffer(tooltip);
  await untilShown(tooltip, { text: "done" });
  await untilTheChatTells(chat, [
    {},
    { words: askedByThePress },
    {},
    { words: askedByThePress },
  ]);
  for (const position of [0, 2])
    await untilShown(inTheChat(chat, position), pressedOffer);
  assert.equal(server.presses().length, 2);
});

test("offers: One id at two answers", async () => {
  using server = await startAndConnect(
    running,
    answeringEach({ one: offering, two: offering, [offer.id]: done }),
  );
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "one");
  await untilTheChatTells(chat, [{ text: "text" }]);
  await sendInTheChat(chat, "two");
  await untilTheChatTells(chat, [{}, { text: "text" }]);
  await pressTheOffer(inTheChat(chat, 0));
  await untilShown(inTheChat(chat, 0), pressedOffer);
  await untilShown(inTheChat(chat, 1), shownOffer);
  await pressTheOffer(inTheChat(chat, 1));
  await untilShown(inTheChat(chat, 1), pressedOffer);
  await untilReceived(server, 4);
  const presses = server.presses();
  assert.deepEqual(
    presses.map(({ accepts }) => accepts),
    [offer.id, offer.id],
  );
  assert.equal(new Set(presses.map(({ id }) => id)).size, 2);
});

test("offers: The person signs in after a press", async () => {
  for (const open of openings) {
    using server = await startAndConnect(running, offering);
    const { page, place } = await open(running);
    await untilShown(place, shownOffer);
    server.answers(signedInOr(server, done));
    await pressTheOffer(place);
    await untilShown(place, {
      ...shownOffer,
      sentence: "서버에 로그인되어 있지 않아요",
    });
    await pressTheAct(place, "로그인");
    const tab = await signInInTheNewTab(running);
    await tab.close();
    await page.bringToFront();
    await untilShown(place, {
      ...shownOffer,
      sentence: "로그인한 뒤에 다시 눌러 주세요",
    });
    await pause(2_000);
    assert.equal(server.presses().length, 1);
    await pressTheOffer(place);
    await untilShown(place, { text: "done" });
    const [first, second, ...others] = server.presses();
    assert.deepEqual(second, first);
    assert.equal(others.length, 0);
  }
});

test("offers: A press without an answer that can be read", async () => {
  for (const [index, open] of openings.entries()) {
    using server = await startAndConnect(
      running,
      offering,
      dropping,
      writing("<p>page</p>"),
      done,
    );
    const { place } = await open(running);
    await pressTheOffer(place);
    for (const sentence of [unreachable, unreadable]) {
      await untilShown(place, {
        ...shownOffer,
        sentence,
        acts: ["보내기", ""][index],
      });
      await pressTheOffer(place);
    }
    await untilShown(place, { text: "done" });
    const [first, ...others] = server.presses();
    assert.deepEqual(others, [first, first]);
  }
});

test("offers: A press without the access to the server", async () => {
  for (const open of openings) {
    using server = await startAndConnect(running, offering, done);
    const { place } = await open(running);
    await untilShown(place, shownOffer);
    await takeTheAccessBack(running, server);
    await pressTheOffer(place);
    await untilShown(place, {
      ...shownOffer,
      sentence: "서버 접근이 꺼져 있어요",
    });
    await pressTheAct(place, "서버 연결");
    const options = await untilATabWith(running, "/options.html");
    await connectIn(options, server.address);
    await options.close();
    await untilShown(place, {
      ...shownOffer,
      sentence: "서버를 연결한 뒤에 다시 눌러 주세요",
    });
    assert.equal(server.presses().length, 0);
    await pressTheOffer(place);
    await untilShown(place, { text: "done" });
    assert.equal(server.presses().length, 1);
  }
});

async function assertEndedWithoutAnOffer(place: Place, sentence: string) {
  const [act, atTheAnswer] = (await place.page.evaluate(
    () => document.querySelector(".log") !== null,
  ))
    ? ["", inTheChat(place.page, -2)]
    : ["보내기", undefined];
  await untilShown(place, { ...noOffer, sentence, acts: act });
  if (atTheAnswer !== undefined) await untilShown(atTheAnswer, pressedOffer);
}

test("offers: Presses that ended without a change", async () => {
  using other = await startAServer();
  const endings = [
    {
      reply: answering({ kind: "failed" }),
      end: async () => undefined,
      sentence: "처리하지 못했어요",
    },
    {
      reply: answering({ kind: "not-allowed" }),
      end: async () => undefined,
      sentence: "이 변경을 할 권한이 없어요",
    },
    {
      reply: working,
      end: (place: Place) => pressTheAct(place, "그만 기다리기"),
      sentence: "더 기다리지 않아요. 서버는 계속할 수 있어요",
    },
    {
      reply: working,
      async end(place: Place) {
        await untilShown(place, { sentence: works });
        await connect(running, other.address);
      },
      sentence: "보낸 서버와 연결이 끊겨서 더 확인하지 못해요",
    },
  ];
  for (const { reply, end, sentence } of endings)
    for (const open of openings) {
      using _ = await startAndConnect(running, offering, reply);
      const { place } = await open(running);
      await pressTheOffer(place);
      await end(place);
      await assertEndedWithoutAnOffer(place, sentence);
    }
});

test("offers: Another server before the press", async () => {
  for (const open of openings) {
    using other = await startAServer();
    using server = await startAndConnect(running, offering, done);
    const { place } = await open(running);
    await untilShown(place, shownOffer);
    await disconnect(running);
    await pressTheOffer(place);
    await untilShown(place, {
      ...shownOffer,
      sentence: "연결된 서버가 없어서 보내지 못했어요",
      acts: "서버 연결",
    });
    await connect(running, other.address);
    await pressTheOffer(place);
    await untilShown(place, {
      ...shownOffer,
      sentence: "제안한 서버와 연결되어 있지 않아서 보내지 않았어요",
      acts: "서버 연결",
    });
    assert.equal(server.presses().length, 0);
    await connect(running, server.address);
    await pressTheOffer(place);
    await untilShown(place, { text: "done" });
    assert.equal(server.presses().length, 1);
    assert.equal(other.received.length, 0);
  }
});

test("offers: Other requests and another site before the press", async () => {
  using server = await startAndConnect(
    running,
    answeringEach({
      words: offering,
      further: answering({ kind: "changed" }),
      [offer.id]: answering({ kind: "failed", text: "too late" }),
    }),
  );
  const { page, chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await untilShown(inTheChat(chat), shownOffer);
  await sendInTheChat(chat, "further");
  await untilTheChatTells(chat, [{}, { sentence: changed }]);
  await page.goto(running.addressAtAnotherSiteOf(twoParts));
  await pressTheOffer(inTheChat(chat, 0));
  await untilTheChatTells(chat, [
    { words: "words" },
    { words: "further" },
    {
      words: askedByThePress,
      sentence: "처리하지 못했어요",
      text: "too late",
    },
  ]);
  const [words] = server.bodiesOfTheSendings();
  const [press] = server.presses();
  assert.equal(press?.page, words?.page);
  assert.equal(press?.conversation, words?.conversation);
});

test("offers: A new conversation before the press", async () => {
  using server = await startAndConnect(running, offering, done);
  const { page, chat } = await openInBoth(running);
  const tooltip = inTheTooltip(page);
  await untilShown(tooltip, shownOffer);
  await pressInTheChat(chat, "새 대화");
  await untilTheChatTells(chat, []);
  await pressTheOffer(tooltip);
  await untilShown(tooltip, { text: "done", sentence: said });
  const [words] = server.bodiesOfTheSendings();
  assert.equal(server.presses()[0]?.conversation, words?.conversation);
  await untilTheChatTells(chat, []);
});

const mostSteps = 12;

async function moveTheFocusToTheOffer(place: Place) {
  const names = new Array<string>();
  for (let steps = 0; steps < mostSteps; steps += 1) {
    await place.page.keyboard.press("Tab");
    const name = await (
      await place.holder()
    ).evaluate((holder) => holder.querySelector("button:focus")?.textContent);
    if (typeof name === "string") names.push(name);
    if (name === offer.label) break;
  }
  return names;
}

test("offers: An offer without a pointer", async () => {
  for (const open of openings) {
    using server = await startAndConnect(running);
    const see = `${server.address}/seen` as const;
    server.answers(answering({ kind: "said", text: "text", see, offer }), done);
    const { place } = await open(running);
    await untilShown(place, shownOffer);
    const holder = await place.holder();
    const start = (await holder.$("textarea")) ?? (await place.page.$(".log"));
    await start?.focus();
    const names = await moveTheFocusToTheOffer(place);
    assert.deepEqual(names.slice(-2), ["새 탭에서 보기", offer.label]);
    const read = await place.page.accessibility.snapshot({
      root: await elementAt(place, buttonOfTheOffer),
    });
    assert.equal(read?.name, `서버의 제안: ${offer.label}`);
    assert.equal(
      read?.description?.replaceAll(/\s+/gu, " "),
      `서버의 제안 ${offer.text}`.replaceAll(/\s+/gu, " "),
    );
    await untilRested(place);
    await place.page.keyboard.press("Enter");
    await untilShown(place, { text: "done" });
    assert.equal(server.presses().length, 1);
    assert.equal(
      await start?.evaluate((element) => element.matches(":focus")),
      true,
    );
  }
});

test("answers: The person went on to another page after a press", async () => {
  const held = heldBack();
  using server = await startAndConnect(
    running,
    offering,
    working,
    held.until(answering({ kind: "changed" })),
  );
  const page = await openAndSend(running);
  await pressTheOffer(inTheTooltip(page));
  await untilTold(page, { sentence: works });
  await page.goto(running.addressOf(twoParts));
  held.letGo();
  await turnOnAndPick(running, page);
  await untilTold(page, {
    sentence: "바꿨어요. 보낸 페이지를 열면 보여요",
    act: "보내기",
  });
  assert.equal(server.presses().length, 1);
  assert.equal((await toldIn(page)).words, "");
});
