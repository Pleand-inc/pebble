import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

import {
  startABrowserWithPebble,
  whole,
} from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import {
  openTheChat,
  sendInTheChat,
  theChatBeside,
  untilTheChatTells,
} from "pebble/test/chat-of-pebble";
import {
  black,
  change,
  changing,
  connectTo,
  draft,
  image,
  keeping,
  look,
  move,
  openTheShop,
  openWithADraft,
  openWithTheAccess,
  red,
  redPart,
  remove,
  talk,
  text,
  turnOnWithTheDraft,
  wordsSentTo,
} from "pebble/test/draft-of-a-server";
import { connect, disconnect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  boxIn,
  buttonOfPebble,
  click,
  heardIn,
  holdsPebble,
  listeningTo,
  middleOf,
  pageOf,
  pointAt,
  pressInPebble,
  pressTheActionIn,
  pressTheButton,
  shownIn,
  untilDrawn,
} from "pebble/test/pebble-in-a-page";
import {
  signInInTheNewTab,
  takeTheAccessBack,
  toldIn,
  twoParts,
  untilReceived,
  untilTheHintSays,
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
import {
  looksOf,
  openTheList,
  pressTheOfferOfTheList,
  shownInPebble,
  toolsIn,
  toolsOfADraft,
  untilItIs,
  untilItLooks,
  untilTheListShows,
  untilThePageShows,
  untilThePinsAre,
  usualTools,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

beforeEach(() => running.closeThePagesOfTheShops());

after(() => running.close());

const pointing = "의견 남기기";
const chatting = "화면 전체에 말하기";
const firstPage = "처음 화면 보기";
const takingBack = "되돌리기";
const blue = "rgb(0, 0, 200)";
const longerThanTheRest = 1_000;
const reached = {
  no: "서버에 닿지 못했어요",
  notInTime: "서버가 제때 답하지 않았어요",
};
const offerOfTheDraft = {
  id: "put-the-draft-on",
  label: "쇼핑몰에 반영",
  text: "변경 1개가 쇼핑몰에 보여요",
};
const bluePart = look("#other", { color: blue });
const merged = "2026-12-29T05:30:00Z";
const step = (written: string, state: string) => ({ text: written, state });

test("bar: A server without a draft", async () => {
  await disconnect(running);
  using server = await startAServer();
  const first = await running.open(twoParts);
  await pressTheActionIn(first, running.extension);
  const usual = { tools: usualTools, hint: "바꿀 곳을 눌러 주세요", acts: [] };
  await untilThePageShows(first, usual);
  server.answersAboutTheDraft(writing("<!doctype html><p>page</p>"));
  await connect(running, server.address);
  const second = await openTheShop(running);
  await turnOnWithTheDraft(running, second, server);
  await pause(300);
  await untilThePageShows(second, usual);
});

test("bar: A draft with changes", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  server.answers(
    changing(
      draft([change([], { merged }), change([redPart]), change([bluePart])], {
        revision: 2,
      }),
    ),
  );
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressTheButton(page);
  await untilThePageShows(page, { tools: [...toolsOfADraft, "반영 2"] });
  const { bar } = await toolsIn(page);
  assert.ok(bar);
  assert.equal(bar.y + bar.height, 800 - 16);
});

test("bar: The last change goes on the site", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([redPart], { merged })], {
      merge: { state: "done", steps: [step("올리기", "done")] },
    }),
  );
  assert.deepEqual((await toolsIn(shop.page)).tools, [...usualTools, "반영"]);
});

test("bar: The names of the tools", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { page } = shop;
  const names = [...toolsOfADraft, "반영"];
  await page.setViewport({ width: 320, height: 640 });
  const assertNamed = async (name: string) => {
    const shown = await toolsIn(page);
    assert.deepEqual(shown.names, [name]);
    const { x, y, width } = await (
      await buttonOfPebble(page, name === "반영" ? "반영 1" : name)
    ).$eval(".name", (each) => {
      const box = each.getBoundingClientRect();
      return { x: box.x, y: box.y, width: box.width };
    });
    assert.ok(x >= 0 && x + width <= 320, `${name}: ${x}, ${width}`);
    const over = shown.boxOfTheHint ?? shown.boxOfTheList;
    assert.ok(over && over.y + over.height <= y, `${name}: ${y}`);
  };
  const pointAtEach = async () => {
    for (const name of names) {
      const button = await buttonOfPebble(
        page,
        name === "반영" ? "반영 1" : name,
      );
      await button.hover();
      await assertNamed(name);
    }
  };
  await pointAtEach();
  await page.mouse.move(10, 300);
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  });
  const tabs = new Array<string>();
  for (let count = 0; count < 12 && tabs.length < names.length; count += 1) {
    await page.keyboard.press("Tab");
    const [name] = (await toolsIn(page)).names;
    if (name === undefined) continue;
    await assertNamed(name);
    tabs.push(name);
  }
  assert.deepEqual(tabs, names);
  await pressInPebble(page, "닫기");
  await pressInPebble(page, pointing);
  await openTheList(page);
  assert.equal((await toolsIn(page)).boxOfTheHint, undefined);
  await pointAtEach();
});

async function boxOfTheNameSeen(page: Page, name: string) {
  assert.deepEqual((await toolsIn(page)).names, [name]);
  const box = await (await shownInPebble(page, ".name")).boundingBox();
  assert.ok(box, `${name} has no box`);
  return box;
}

test("bar: A press at the name of a tool", async () => {
  const page = await running.open(
    pageOf(
      '<a id="link" href="#place">link</a>',
      "a { position: fixed; inset: auto 0 0; height: 200px }",
    ),
  );
  await pressTheActionIn(page, running.extension);
  for (let count = 0; count < 12; count += 1) {
    if ((await toolsIn(page)).names.includes(pointing)) break;
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Space");
  assert.deepEqual((await toolsIn(page)).on, []);
  const { x, y } = middleOf(await boxOfTheNameSeen(page, pointing));
  await page.mouse.click(x, y);
  assert.deepEqual((await toolsIn(page)).on, []);
  assert.equal(new URL(page.url()).hash, "#place");
});

test("bar: A tooltip over the place of a name", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([redPart])]),
    pageOf(
      '<div id="part"></div>',
      "#part { position: fixed; left: 340px; top: 753px; width: 30px; height: 20px }",
    ),
  );
  const { server, page } = shop;
  await click(page, "#part");
  await page.keyboard.type("words");
  const button = await buttonOfPebble(page, "반영 1");
  await button.hover();
  const clip = await boxOfTheNameSeen(page, "반영");
  const drawnThere = () => page.screenshot({ clip, encoding: "base64" });
  const besideTheName = await drawnThere();
  await page.mouse.move(10, 300);
  assert.deepEqual((await toolsIn(page)).names, []);
  assert.ok(
    besideTheName === (await drawnThere()),
    "the name is drawn over the tooltip",
  );
  await button.hover();
  const { x, y } = middleOf(clip);
  await page.mouse.click(x, y);
  await untilItIs(
    () => wordsSentTo(server).length === 1,
    "the press at the place of the name sent nothing",
  );
  assert.equal(wordsSentTo(server)[0]?.words, "words");
});

test("bar: A link while the tool is off", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([redPart])]),
    pageOf(
      '<p id="part">part</p><button id="button">button</button><a id="link" href="#place">link</a><div style="height: 2000px"></div><p id="place">place</p>',
      "",
      listeningTo("pointerdown mousedown click", "button"),
    ),
  );
  const { page } = shop;
  await pressInPebble(page, pointing);
  await pointAt(page, "#part");
  assert.equal((await toolsIn(page)).isPointed, false);
  await click(page, "#button");
  assert.deepEqual(await heardIn(page), ["pointerdown", "mousedown", "click"]);
  await page.focus("#link");
  await page.keyboard.press("Enter");
  assert.equal(new URL(page.url()).hash, "#place");
  assert.equal(await looksOf(page, "#part", "color"), red);
  await page.evaluate(() => scrollTo(0, 0));
  await pressInPebble(page, pointing);
  await pointAt(page, "#part");
  assert.deepEqual((await shownIn(page))?.pointed, await boxIn(page, "#part"));
});

test("bar: A frame while the tool is off", async () => {
  const page = await running.open(
    pageOf(
      `<iframe id="frame" src="${running.addressAtAnotherSiteOf(
        pageOf(
          '<button id="button">button</button>',
          "button { width: 200px; height: 100px }",
          listeningTo("click", "button"),
        ),
      )}" width="300" height="200"></iframe>`,
    ),
  );
  await pressTheActionIn(page, running.extension);
  await pressInPebble(page, pointing);
  const { x, y } = await boxIn(page, "#frame");
  await page.mouse.click(x + 60, y + 60);
  const frame = await (await page.$("#frame"))?.contentFrame();
  assert.ok(frame);
  await untilItIs(
    async () => (await frame.evaluate("heard.length")) === 1,
    "the button got no click",
  );
});

test("bar: The tool is put away beside written words", async () => {
  const page = await running.open(
    pageOf(
      '<button id="button">button</button><div style="height: 300px"></div><p id="part">part</p>',
      "",
      listeningTo("click", "button"),
    ),
  );
  await pressTheActionIn(page, running.extension);
  await click(page, "#part");
  await page.keyboard.type("words");
  await pressInPebble(page, pointing);
  await assertPicked(page, "#part");
  assert.equal((await toldIn(page)).words, "words");
  await click(page, "#button");
  assert.deepEqual(await heardIn(page), ["click"]);
});

test("bar: The tool after a load", async () => {
  running.putAt("/elsewhere", whole(twoParts));
  using shop = await openWithTheAccess(
    running,
    draft(),
    pageOf('<a id="link" href="/elsewhere">link</a>'),
  );
  const { page } = shop;
  await page.reload();
  await untilThePageShows(page, { tools: usualTools, on: [] });
  await Promise.all([page.waitForNavigation(), page.click("#link")]);
  assert.equal(new URL(page.url()).pathname, "/elsewhere");
});

const pageOfEachKind = pageOf(
  '<main id="main"><h1 id="title">Cups</h1><img id="picture" src="/cup.png" alt=""><p id="gone">gone</p><p id="part">part</p><p id="moving">moving</p></main>',
);

const eachKind = [
  redPart,
  text("#title", "Cups", "컵"),
  image("#picture", "/cup.png", "/cups.png"),
  move("#moving", "#main", "#title"),
  remove("#gone"),
];

const readThePage = `[
  getComputedStyle(part).color,
  title.textContent,
  picture.getAttribute("src"),
  main.firstElementChild.id,
  document.querySelector("#gone") !== null,
].join(", ")`;

const original = `${black}, Cups, /cup.png, title, true`;
const drawn = `${red}, 컵, /cups.png, moving, false`;

test("bar: Before and after", async () => {
  using shop = await openWithADraft(
    running,
    draft([change(eachKind)], { talks: [talk()] }),
    pageOfEachKind,
  );
  const { server, page } = shop;
  const second = await openTheShop(running, pageOfEachKind);
  await turnOnWithTheDraft(running, second, server);
  await page.bringToFront();
  assert.equal(await page.evaluate(readThePage), drawn);
  await pressInPebble(page, firstPage);
  assert.equal(await page.evaluate(readThePage), original);
  await page.evaluate("main.innerHTML = main.innerHTML");
  await pause(200);
  assert.equal(await page.evaluate(readThePage), original);
  const seen = await toolsIn(page);
  assert.ok(seen.on.includes(firstPage));
  assert.deepEqual(seen.pins, []);
  assert.equal(await second.evaluate(readThePage), drawn);
  await pressInPebble(page, firstPage);
  assert.equal(await page.evaluate(readThePage), drawn);
  assert.equal((await toolsIn(page)).on.includes(firstPage), false);
  await untilThePinsAre(page, ["문단: words"]);
});

test("bar: Another tool on the first page", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { server, page } = shop;
  const assertDrawnAfter = async (tool: string) => {
    await pressInPebble(page, firstPage);
    assert.equal(await looksOf(page, "#part", "color"), black);
    await pressInPebble(page, tool);
    assert.equal((await toolsIn(page)).on.includes(firstPage), false);
  };
  await assertDrawnAfter(pointing);
  assert.equal(await looksOf(page, "#part", "color"), red);
  assert.equal((await toolsIn(page)).on.includes(pointing), false);
  await assertDrawnAfter("반영 1");
  assert.equal(await looksOf(page, "#part", "color"), red);
  assert.ok((await toolsIn(page)).list);
  await assertDrawnAfter(chatting);
  assert.equal(await looksOf(page, "#part", "color"), red);
  await theChatBeside(running, page);
  server.answersAboutTheDraft(keeping(draft([], { revision: 2 })));
  await assertDrawnAfter(takingBack);
  await untilItIs(
    () =>
      server.receivedAboutTheDraft.at(-1)?.path === "/pebble/v1/changes/undo",
    "nothing was taken back",
  );
  await untilThePageShows(page, { tools: usualTools });
});

test("bar: A new change on the first page", async () => {
  const first = change([redPart]);
  using shop = await openWithADraft(running, draft([first]));
  const { server, page } = shop;
  const chat = await openTheChat(running, page);
  await pressInPebble(page, firstPage);
  server.answers(
    changing(draft([first, change([bluePart])], { revision: 2 }), {
      text: "text",
    }),
  );
  await sendInTheChat(chat, "words");
  await untilTheChatTells(chat, [{ text: "text" }]);
  await untilThePageShows(page, { tools: [...toolsOfADraft, "반영 2"] });
  assert.equal(await looksOf(page, "#part", "color"), black);
  assert.equal(await looksOf(page, "#other", "color"), black);
  await pressInPebble(page, firstPage);
  await untilItLooks(page, "#part", { color: red });
  await untilItLooks(page, "#other", { color: blue });
});

function undone({
  receivedAboutTheDraft,
}: Awaited<ReturnType<typeof startAServer>>) {
  return receivedAboutTheDraft
    .filter(({ path }) => path === "/pebble/v1/changes/undo")
    .map(({ body }) => body);
}

test("bar: Two changes, one after the other", async () => {
  const [first, second, third] = [
    change([redPart], { words: "first" }),
    change([bluePart], { words: "second" }),
    change([], { words: "third", merged }),
  ];
  using shop = await openWithADraft(running, draft([first, second, third]));
  const { server, page } = shop;
  await untilItLooks(page, "#other", { color: blue });
  const { letGo, until } = heldBack();
  server.answersAboutTheDraft(
    until(keeping(draft([first, third], { revision: 2 }))),
    keeping(draft([third], { revision: 3 })),
  );
  await pressInPebble(page, takingBack, 2);
  letGo();
  await untilTheHintSays(page, "되돌렸어요 · second");
  assert.equal(await looksOf(page, "#other", "color"), black);
  assert.equal(await looksOf(page, "#part", "color"), red);
  await pressInPebble(page, takingBack);
  await untilTheHintSays(page, "되돌렸어요 · first");
  assert.equal(await looksOf(page, "#part", "color"), black);
  assert.deepEqual((await toolsIn(page)).tools, usualTools);
  assert.deepEqual(undone(server), [
    { page: page.url(), change: second.id },
    { page: page.url(), change: first.id },
  ]);
});

test("bar: A change of another person in between", async () => {
  const [first, second] = [change([redPart]), change([bluePart])];
  using shop = await openWithADraft(running, draft([first]));
  const { server, page } = shop;
  server.answersAboutTheDraft(keeping(draft([first, second], { revision: 2 })));
  await pressInPebble(page, takingBack);
  await untilTheHintSays(
    page,
    "그 사이 새 변경이 생겨서 되돌리지 않았어요. 다시 누르면 새 변경을 되돌려요",
  );
  assert.equal(await looksOf(page, "#part", "color"), red);
  assert.equal(await looksOf(page, "#other", "color"), blue);
});

test("bar: Changes in the list", async () => {
  using shop = await openWithADraft(
    running,
    draft(
      [
        change([redPart], { words: "first", name: "문단" }),
        change([], { words: "on the site", merged }),
        change([bluePart], { words: "second", name: "글", by: "다른 멤버" }),
      ],
      { whyNoOffer: "관리자만 반영할 수 있어요" },
    ),
  );
  const { page } = shop;
  await openTheList(page);
  assert.ok(await page.$('::-p-aria([role="dialog"][name="반영"])'));
  assert.partialDeepStrictEqual((await toolsIn(page)).list, {
    title: "아직 반영하지 않은 변경 2개",
    changes: [
      ["second", "글 · 다른 멤버"],
      ["first", "문단"],
    ],
    whyNoOffer: "관리자만 반영할 수 있어요",
    offers: [],
  });
});

test("bar: The list is closed", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { page } = shop;
  for (const close of [
    () => openTheList(page),
    () => pressInPebble(page, "닫기"),
    () => page.keyboard.press("Escape"),
  ]) {
    await openTheList(page);
    assert.ok((await toolsIn(page)).list);
    if ((await toolsIn(page)).acts.includes("닫기"))
      await closeTheQuestion(page);
    await close();
    const { list, focused } = await toolsIn(page);
    assert.deepEqual({ list, focused }, { list: undefined, focused: "반영 1" });
  }
});

async function closeTheQuestion(page: Page) {
  const closing = await shownInPebble(page, ".hint .second");
  await (await closing.toElement("button")).click();
  await untilDrawn(page);
}

test("bar: A list longer than the window", async () => {
  using shop = await openWithADraft(
    running,
    draft(
      Array.from({ length: 40 }, () => change([redPart])),
      { offer: offerOfTheDraft },
    ),
  );
  const { page } = shop;
  await closeTheQuestion(page);
  await page.setViewport({ width: 390, height: 600 });
  await openTheList(page);
  const { bar, boxOfTheList, list } = await toolsIn(page);
  assert.ok(bar && boxOfTheList);
  assert.ok(boxOfTheList.y >= 0 && boxOfTheList.x >= 0);
  assert.ok(boxOfTheList.x + boxOfTheList.width <= 390);
  assert.ok(boxOfTheList.y + boxOfTheList.height <= bar.y);
  assert.equal(list?.changes.length, 40);
  assert.deepEqual(list.offers, [offerOfTheDraft.text]);
  const changes = await page.waitForSelector(
    '::-p-aria([role="list"][name="변경"])',
  );
  assert.ok(changes);
  const placesOf = () =>
    changes.evaluate((element) => {
      const root = element.getRootNode();
      const offer =
        root instanceof ShadowRoot
          ? root.querySelector(".list .what-it-does")
          : null;
      const box = offer?.getBoundingClientRect();
      return { scrolled: element.scrollTop, bottom: box?.bottom };
    });
  const { bottom = Infinity } = await placesOf();
  assert.ok(bottom <= boxOfTheList.y + boxOfTheList.height);
  await changes.focus();
  await page.keyboard.press("ArrowDown");
  await untilItIs(
    async () => (await placesOf()).scrolled > 0,
    "the changes were not scrolled",
  );
});

test("bar: The press of the offer", async () => {
  const kept = change([redPart]);
  using shop = await openWithADraft(
    running,
    draft([kept], { offer: offerOfTheDraft }),
  );
  const { server, page } = shop;
  server.answers(working);
  await openTheList(page);
  await pressTheOfferOfTheList(page);
  await untilTheListShows(page, {
    offers: [offerOfTheDraft.text],
    refusedPress:
      "버튼이 움직였거나 가려져 있어서 보내지 않았어요. 다시 눌러 주세요",
  });
  assert.equal(server.received.length, 0);
  await pause(longerThanTheRest);
  await pressTheOfferOfTheList(page, 2);
  await untilTheListShows(page, { press: "서버가 작업하는 중이에요" });
  const [pressed, ...others] = server.presses();
  assert.deepEqual(others, []);
  assert.partialDeepStrictEqual(pressed, {
    page: page.url(),
    accepts: offerOfTheDraft.id,
  });
  server.answers(
    changing(draft([{ ...kept, merged }], { revision: 2, merge: doneWork })),
  );
  await untilTheListShows(page, {
    title: "반영하지 않은 변경이 없어요",
    changes: [],
  });
});

const doneWork = { state: "done", steps: [step("올리기", "done")] };

async function openWithAnOffer() {
  const shop = await openWithADraft(
    running,
    draft([change([redPart])], { offer: offerOfTheDraft }),
  );
  await openTheList(shop.page);
  await pause(longerThanTheRest);
  return shop;
}

test("bar: A press that did not arrive", async () => {
  using shop = await openWithAnOffer();
  const { server, page } = shop;
  server.answers(dropping);
  await pressTheOfferOfTheList(page);
  await untilTheListShows(page, {
    press: "서버에 닿지 못했어요. 잠시 뒤에 다시 눌러 주세요",
    labels: [offerOfTheDraft.label],
  });
  server.answers(working);
  await pause(longerThanTheRest);
  await pressTheOfferOfTheList(page);
  await untilReceived(server, 2);
  const [first, second] = server.presses();
  assert.deepEqual(second, first);
});

function toNobodyAt(address: string) {
  return answering({ kind: "signed-out", signIn: `${address}/login` });
}

test("bar: A press that is not carried out", async () => {
  for (const [replyAt, shown] of [
    [
      () => answering({ kind: "not-allowed", text: "관리자만 할 수 있어요" }),
      { press: "이 변경을 할 권한이 없어요\n관리자만 할 수 있어요" },
    ],
    [() => answering({ kind: "failed" }), { press: "처리하지 못했어요" }],
    [toNobodyAt, { press: "서버에 로그인되어 있지 않아요", acts: ["로그인"] }],
    [
      () => writing("<p>page</p>"),
      { press: "서버의 답을 읽지 못했어요. 잠시 뒤에 다시 눌러 주세요" },
    ],
    [
      () => silent,
      { press: "서버가 제때 답하지 않았어요. 잠시 뒤에 다시 눌러 주세요" },
    ],
  ] as const) {
    using shop = await openWithAnOffer();
    const { server, page } = shop;
    server.answers(replyAt(server.address));
    await pressTheOfferOfTheList(page);
    await untilTheListShows(page, { ...shown });
    await page.close();
  }
});

test("bar: A work and its end", async () => {
  const steps = [
    step("비교", "done"),
    step("올리기", "working"),
    step("확인", "waiting"),
    step("알리기", "failed"),
  ];
  const back = {
    id: "back",
    label: "되돌리기",
    text: "반영하기 전으로 돌려요",
  };
  using shop = await openWithADraft(
    running,
    draft([change([redPart])], { merge: { state: "working", steps } }),
  );
  const { server, page } = shop;
  await openTheList(page);
  await untilTheListShows(page, {
    steps: [
      ["비교", "했어요"],
      ["올리기", "하는 중"],
      ["확인", "기다리는 중"],
      ["알리기", "못 했어요"],
    ],
  });
  server.answersAboutTheDraft(
    keeping(
      draft([], {
        revision: 2,
        merge: {
          state: "done",
          steps: [step("올리기", "done")],
          text: "쇼핑몰에 반영했어요",
          offer: back,
        },
      }),
    ),
  );
  await untilTheListShows(page, {
    text: "쇼핑몰에 반영했어요",
    offers: [back.text],
  });
  server.answers(working);
  await pause(longerThanTheRest);
  await pressTheOfferOfTheList(page);
  await untilReceived(server, 1);
  assert.equal(server.presses()[0]?.accepts, back.id);
});

test("bar: A work that stopped", async () => {
  const goOn = {
    id: "go-on",
    label: "이어서 반영",
    text: "남은 것을 반영해요",
  };
  using shop = await openWithADraft(
    running,
    draft([change([redPart])], {
      offer: offerOfTheDraft,
      merge: {
        state: "stopped",
        steps: [step("올리기", "failed")],
        text: "올리다가 멈췄어요",
        offer: goOn,
      },
    }),
  );
  const { server, page } = shop;
  server.answers(working);
  await openTheList(page);
  await untilTheListShows(page, {
    text: "올리다가 멈췄어요",
    offers: [goOn.text, offerOfTheDraft.text],
  });
  await pause(longerThanTheRest);
  await pressTheOfferOfTheList(page);
  await untilReceived(server, 1);
  assert.equal(server.presses()[0]?.accepts, goOn.id);
});

function workAt(revision: keyof unknown[], state: string, states: string[]) {
  return keeping(
    draft([change([redPart])], {
      revision,
      merge: {
        state,
        steps: states.map((each, index) => step(`step ${index}`, each)),
      },
    }),
  );
}

test("bar: A work that goes on and ends", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  const askedBefore = server.receivedAboutTheDraft.length;
  server.answersAboutTheDraft(
    workAt(2, "working", ["working", "waiting"]),
    workAt(3, "working", ["done", "working"]),
    dropping,
    workAt(4, "done", ["done", "done"]),
  );
  await pressTheActionIn(page, running.extension);
  await turnOnWithTheDraft(running, page, server);
  await openTheList(page);
  const withoutTakingBack = [...usualTools, firstPage, "반영 1"];
  await untilTheListShows(page, {
    steps: [
      ["step 0", "하는 중"],
      ["step 1", "기다리는 중"],
    ],
  });
  assert.deepEqual((await toolsIn(page)).tools, withoutTakingBack);
  await untilTheListShows(page, {
    steps: [
      ["step 0", "했어요"],
      ["step 1", "하는 중"],
    ],
  });
  assert.deepEqual((await toolsIn(page)).tools, withoutTakingBack);
  await untilTheListShows(page, {
    steps: [
      ["step 0", "했어요"],
      ["step 1", "했어요"],
    ],
  });
  assert.deepEqual((await toolsIn(page)).tools, [...toolsOfADraft, "반영 1"]);
  await pause(4_000);
  const questions = server.receivedAboutTheDraft.slice(askedBefore);
  assert.equal(questions.length, 4);
  for (const [index, { at }] of questions.slice(1).entries()) {
    const asked = questions[index];
    const since = at - (asked?.answeredAt ?? asked?.at ?? at);
    assert.ok(since >= 1_900 && since < 10_000, `${since}`);
  }
});

test("bar: A page that is loaded while the work goes on", async () => {
  using shop = await openWithTheAccess(running, draft());
  const { server, page } = shop;
  server.answersAboutTheDraft(workAt(2, "working", ["working"]));
  await page.reload();
  await untilThePageShows(page, {
    tools: [...usualTools, firstPage, "반영 1"],
  });
  await openTheList(page);
  await untilTheListShows(page, { steps: [["step 0", "하는 중"]] });
  server.answersAboutTheDraft(workAt(3, "done", ["done"]));
  await untilTheListShows(page, { steps: [["step 0", "했어요"]] });
});

async function assertTold(page: Page, hint: string, acts: string[]) {
  await untilThePageShows(page, { hint, acts });
  assert.equal(await looksOf(page, "#part", "color"), red);
}

test("bar: Each cause", async () => {
  const kept = draft([change([redPart])]);
  const own = await startABrowserWithPebble();
  try {
    for (const [reply, hint, acts] of [
      [writing("<p>page</p>"), "서버의 답을 읽지 못했어요", []],
      [silent, reached.notInTime, []],
      [
        answering({ kind: "not-allowed", text: "관리자만 할 수 있어요" }),
        "이 변경을 할 권한이 없어요\n관리자만 할 수 있어요",
        [],
      ],
      [
        answering({ kind: "failed", text: "다른 작업이 있어요" }),
        "처리하지 못했어요\n다른 작업이 있어요",
        [],
      ],
    ] as const) {
      using shop = await openWithADraft(own, kept);
      const { server, page } = shop;
      server.answersAboutTheDraft(reply);
      await pressInPebble(page, takingBack);
      await assertTold(page, hint, [...acts]);
    }
    using shop = await openWithADraft(own, kept);
    const { server, page } = shop;
    server.answersAboutTheDraft(toNobodyAt(server.address));
    await pressInPebble(page, takingBack);
    await assertTold(page, "서버에 로그인되어 있지 않아요", ["로그인"]);
    await takeTheAccessBack(own, server);
    await pressInPebble(page, takingBack);
    await assertTold(page, "서버 접근이 꺼져 있어요", ["서버 연결"]);

    using another = await openWithADraft(own, kept);
    another.server.close();
    await pressInPebble(another.page, takingBack);
    await assertTold(another.page, reached.no, []);
    await own.browser.uninstallExtension(own.extension.id);
    await pressInPebble(another.page, takingBack);
    await assertTold(
      another.page,
      "pebble이 바뀌었어요. 페이지를 새로고침해 주세요",
      ["새로고침"],
    );
  } finally {
    await own.close();
  }
});

test("bar: A talk that could not be settled", async () => {
  using shop = await openWithADraft(running, draft([], { talks: [talk()] }));
  const { server, page } = shop;
  await pressInPebble(page, "문단: words");
  server.answersAboutTheDraft(answering({ kind: "failed", text: "바빠요" }));
  await pressInPebble(page, "해결");
  await untilTheHintSays(page, "처리하지 못했어요\n바빠요");
  await assertPicked(page, "#part");
  await untilThePinsAre(page, ["문단: words"]);
});

test("bar: The draft cannot be asked for at a load", async () => {
  using shop = await openWithTheAccess(running, draft([change([redPart])]));
  const { server, page } = shop;
  server.answersAboutTheDraft(dropping);
  await page.reload();
  await untilThePageShows(page, { hint: reached.no, acts: ["다시 가져오기"] });
  assert.equal(await looksOf(page, "#part", "color"), red);
  server.answersAboutTheDraft(
    keeping(draft([change([bluePart])], { revision: 2 })),
  );
  await pressInPebble(page, "다시 가져오기");
  await untilItLooks(page, "#other", { color: blue });
  await untilThePageShows(page, { acts: [] });
});

test("bar: The person signs in", async () => {
  using server = await connectTo(running, draft());
  server.answersAboutTheDraft(
    signedInOr(server, keeping(draft([change([redPart])]))),
  );
  const page = await openTheShop(running);
  await pressTheActionIn(page, running.extension);
  await untilTheHintSays(page, "서버에 로그인되어 있지 않아요");
  await (await buttonOfPebble(page, "로그인")).click();
  const tab = await signInInTheNewTab(running);
  await tab.close();
  await page.bringToFront();
  await untilItLooks(page, "#part", { color: red });
});

test("bar: A page of another site", async () => {
  const told = "이 주소는 연결된 쇼핑몰이 아니에요";
  using server = await connectTo(running, draft());
  server.answersAboutTheDraft(answering({ kind: "said", text: told }));
  const page = await openTheShop(running);
  await pressTheActionIn(page, running.extension);
  await untilTheHintSays(page, told);
  assert.deepEqual((await toolsIn(page)).tools, usualTools);
  await pressTheActionIn(page, running.extension);
  await turnOnWithTheDraft(running, page, server);
  await pause(300);
  assert.partialDeepStrictEqual(await toolsIn(page), {
    tools: usualTools,
    hint: "바꿀 곳을 눌러 주세요",
  });
});

test("bar: No pointer at the bar", async () => {
  for (const key of ["Enter", "Space"] as const) {
    using shop = await openWithADraft(
      running,
      draft([change([redPart])], {
        talks: [talk()],
        offer: offerOfTheDraft,
      }),
      pageOf(
        '<p id="part">part</p><p id="other">other</p>',
        "",
        listeningTo("keydown keyup click", "document"),
      ),
    );
    const { server, page } = shop;
    const goTo = async (name: string) => {
      const passed = new Array<unknown>();
      for (let count = 0; count < 20; count += 1) {
        await page.keyboard.press("Tab");
        const focused = await focusedIn(page);
        passed.push(focused?.name);
        if (focused?.name === name) {
          assert.equal(focused.style, "solid", name);
          return;
        }
      }
      assert.fail(`${name} is not among ${passed.join(", ")}`);
    };
    const press = async (name: string) => {
      await goTo(name);
      await page.keyboard.press(key);
      await untilDrawn(page);
    };
    await press(pointing);
    assert.deepEqual((await toolsIn(page)).on, []);
    await press(firstPage);
    assert.equal(await looksOf(page, "#part", "color"), black);
    await press(firstPage);
    await press("문단: words");
    await assertPicked(page, "#part");
    await page.keyboard.press("Escape");
    await press("닫기");
    assert.deepEqual((await toolsIn(page)).acts, []);
    await press("반영 1");
    assert.ok((await toolsIn(page)).list);
    server.answers(working);
    await goTo(`서버의 제안: ${offerOfTheDraft.label}`);
    await pause(longerThanTheRest);
    await page.keyboard.press(key);
    await untilReceived(server, 1);
    await press("닫기");
    assert.equal((await toolsIn(page)).list, undefined);
    server.answersAboutTheDraft(keeping(draft([], { revision: 2 })));
    await press(takingBack);
    await untilItLooks(page, "#part", { color: black });
    await press(chatting);
    await theChatBeside(running, page);
    const heard = await heardIn(page);
    assert.ok(Array.isArray(heard));
    assert.equal(heard.includes("click"), false);
    assert.equal(await holdsPebble(page), true);
    assert.equal(middleOf(await boxIn(page, "#part")).x > 0, true);
  }
});

async function focusedIn(page: Page) {
  const bar = await page.waitForSelector(
    '::-p-aria([role="toolbar"][name="화면 도구"])',
  );
  return bar?.evaluate((element) => {
    const root = element.getRootNode();
    const focused = root instanceof ShadowRoot ? root.activeElement : null;
    if (focused === null) return undefined;
    return {
      name: focused.ariaLabel ?? focused.textContent,
      style: getComputedStyle(focused).outlineStyle,
    };
  });
}
