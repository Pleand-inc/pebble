import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import {
  noOffer,
  offer,
  openInBoth,
  sendFromTheTooltip,
  shownOffer,
  startAndConnect,
} from "pebble/test/asking-with-an-offer";
import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { openWithAChat, sendInTheChat } from "pebble/test/chat-of-pebble";
import { contrastOf, isLight } from "pebble/test/contrast";
import { eventually } from "pebble/test/pebble-in-a-page";
import {
  openAndSend,
  placeOfTheTabInFront,
  tabsWith,
  turnOnAndPick,
  twoParts,
  untilATabWith,
  untilReceived,
} from "pebble/test/sending-in-a-page";
import {
  answering,
  answeringEach,
  heldBack,
  working,
} from "pebble/test/server-for-pebble";
import type { ServerForPebble } from "pebble/test/server-for-pebble";
import {
  boxAt,
  elementAt,
  inTheChat,
  inTheTooltip,
  pressAsSoonAsItIsShown,
  pressTheOffer,
  pressToSee,
  sendMoreWords,
  untilShown,
} from "pebble/test/what-is-offered";
import type { Place } from "pebble/test/what-is-offered";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const toBeSeenElsewhere = "바꿨어요. 새 탭에서 보기를 누르면 보여요";
const refusedAddress = "서버가 알려 준 주소를 열 수 없어요";
const refusedOffer = "서버의 제안을 읽지 못했어요";
const refusedPress =
  "버튼이 움직였거나 가려져 있어서 보내지 않았어요. 다시 눌러 주세요";

function placeToSee({ address }: ServerForPebble) {
  return `${address}/seen` as const;
}

test("offers: A change that is seen at another address", async () => {
  using server = await startAndConnect(running);
  const see = placeToSee(server);
  server.answers(answering({ kind: "changed", see }));
  const { page, places } = await openInBoth(running);
  const place = await placeOfTheTabInFront(running);
  await running.open(twoParts);
  await running.open(twoParts);
  await page.bringToFront();
  await page.evaluate("var isAsBefore = true");
  for (const [index, at] of places.entries()) {
    await page.bringToFront();
    await untilShown(at, {
      host: new URL(see).host,
      seeing: "새 탭에서 보기",
      sentence: toBeSeenElsewhere,
    });
    assert.equal((await tabsWith(running, "/seen")).length, index);
    await pressToSee(at, index === 0 ? 2 : 1);
    await eventually(async () => {
      const tabs = await tabsWith(running, "/seen");
      assert.deepEqual(
        tabs.map((tab) => tab.url()),
        Array.from({ length: index + 1 }, () => see),
      );
      assert.equal(await placeOfTheTabInFront(running), place + 1);
    });
  }
  await page.bringToFront();
  for (const at of places) await untilShown(at, { host: new URL(see).host });
  assert.equal((await tabsWith(running, "/seen")).length, 2);
  assert.equal(await page.evaluate("isAsBefore"), true);
});

test("offers: Each other answer with an address", async () => {
  using server = await startAndConnect(running);
  const see = placeToSee(server);
  const sentences = {
    said: { sentence: "서버가 답했어요", acts: ["보내기", ""] },
    "not-allowed": {
      sentence: "이 변경을 할 권한이 없어요",
      acts: ["보내기", "다시 보내기"],
    },
    failed: {
      sentence: "처리하지 못했어요. 잠시 뒤에 다시 보내 주세요",
      acts: ["보내기", "다시 보내기"],
    },
  };
  for (const [kind, { sentence, acts }] of Object.entries(sentences)) {
    server.answers(answering({ kind, text: kind, see }));
    const { places } = await openInBoth(running);
    for (const [index, place] of places.entries())
      await untilShown(place, {
        sentence,
        acts: acts[index],
        text: kind,
        host: new URL(see).host,
        seeing: "새 탭에서 보기",
      });
  }
});

test("offers: The page is loaded again after a change of a copy", async () => {
  using server = await startAndConnect(running);
  server.answers(answering({ kind: "changed", see: placeToSee(server) }));
  const { page, places } = await openInBoth(running);
  const [tooltip, chat] = places;
  assert.ok(tooltip && chat);
  await untilShown(tooltip, { sentence: toBeSeenElsewhere, acts: "보내기" });
  await untilShown(chat, { sentence: toBeSeenElsewhere, acts: "" });
  const comingOnes = [
    () => page.reload(),
    () => page.goto(running.addressOf(twoParts)),
  ];
  for (const goOn of comingOnes) {
    await goOn();
    await page.evaluate(() => document.fonts.ready);
    await untilShown(chat, {
      sentence: toBeSeenElsewhere,
      acts: "",
      seeing: "새 탭에서 보기",
    });
  }
});

test("offers: A change of a copy that ends beside another page", async () => {
  using server = await startAndConnect(running);
  const held = heldBack();
  const changed = answering({ kind: "changed", see: placeToSee(server) });
  server.answers(working, held.until(changed));
  const page = await openAndSend(running);
  await untilReceived(server, 1);
  await page.goto(running.addressOf(twoParts));
  held.letGo();
  await turnOnAndPick(running, page);
  await untilShown(inTheTooltip(page), {
    sentence: toBeSeenElsewhere,
    acts: "보내기",
  });
});

test("offers: The longest address", async () => {
  using server = await startAndConnect(running);
  const start = `${server.address}/` as const;
  const see = start.padEnd(2_000, "a");
  server.answers(answering({ kind: "said", text: "text", see }));
  const page = await openAndSend(running);
  await untilShown(inTheTooltip(page), { seeing: "새 탭에서 보기" });
  await pressToSee(inTheTooltip(page));
  const tab = await untilATabWith(running, "aaaa");
  assert.equal(tab.url(), see);
});

test("offers: Addresses of other kinds", async () => {
  using server = await startAndConnect(running);
  const addresses = [
    "javascript:document.title='taken'",
    "data:text/html,taken",
    "file:///etc/hosts",
    "chrome://version",
    "/list?category=3",
    "",
    "https://shop.example/".padEnd(2_001, "a"),
    3,
    null,
  ];
  server.answers(answering({ kind: "said", text: "text" }));
  const { page, places } = await openInBoth(running);
  for (const [count, see] of addresses.entries()) {
    const text = `text ${count}` as const;
    server.answers(answering({ kind: "changed", text, see, offer }));
    await sendMoreWords(inTheTooltip(page));
    for (const [index, place] of places.entries())
      await untilShown(place, {
        ...shownOffer,
        sentence: "바꿨어요",
        text,
        acts: ["보내기", ""][index],
        host: "",
        seeing: "",
        refusedAddress,
      });
  }
});

test("offers: An offer on each kind of answer", async () => {
  using server = await startAndConnect(running);
  const see = placeToSee(server);
  const { page, chat } = await openWithAChat(running);
  await chat.setViewport({ width: 360, height: 900 });
  for (const kind of ["said", "changed", "not-allowed", "failed"]) {
    server.answers(answering({ kind, text: kind, see, offer }));
    await sendFromTheTooltip(page);
    for (const place of [inTheTooltip(page), inTheChat(chat)]) {
      await untilShown(place, { ...shownOffer, text: kind });
      const boxes = await Promise.all(
        [
          ".sending > p, .answer > p",
          ".text",
          ".place > button",
          ".whose",
          ".what-it-does",
          ".press > button",
        ].map((selector) => boxAt(place, selector)),
      );
      const tops = boxes.map(({ y }) => y);
      assert.deepEqual(
        tops,
        tops.toSorted((one, other) => one - other),
      );
      const { height } = await boxAt(place, ".what-it-does");
      const { height: heightOfOneLine } = await boxAt(place, ".whose");
      assert.ok(height > 1.5 * heightOfOneLine);
    }
  }
});

test("offers: Answers that do not end the request", async () => {
  using server = await startAndConnect(running);
  const see = placeToSee(server);
  const signIn = `${server.address}/login` as const;
  server.answers(
    answering({ kind: "working", see, offer }),
    answering({ kind: "signed-out", signIn, see, offer }),
  );
  const { places } = await openInBoth(running);
  for (const sentence of [
    "서버가 작업하는 중이에요",
    "서버에 로그인되어 있지 않아요",
  ])
    for (const place of places)
      await untilShown(place, { ...noOffer, sentence, host: "", seeing: "" });
});

test("offers: Markup in an offer", async () => {
  using server = await startAndConnect(running);
  const text = `<img src="${server.address}/image"> <a href="/">a</a>` as const;
  const label = "<b>굵게</b>";
  server.answers(
    answering({ kind: "said", text: "text", offer: { id: "1", label, text } }),
  );
  const { places } = await openInBoth(running);
  for (const place of places) {
    await untilShown(place, { does: text, label });
    const holder = await place.holder();
    assert.equal((await holder.$$(".offer img, .offer a, .offer b")).length, 0);
  }
  assert.deepEqual(server.visited, []);
});

async function lettersAt(place: Place, selector: string) {
  return (await elementAt(place, selector)).evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const letters = range.getBoundingClientRect();
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return {
      top: letters.top,
      bottom: letters.bottom,
      areInside:
        letters.left >= left - 1 &&
        letters.right <= right + 1 &&
        letters.top >= top - 1 &&
        letters.bottom <= bottom + 1,
      overflow: getComputedStyle(element).overflow,
    };
  });
}

async function assertSeenWhole(place: Place) {
  const text = await lettersAt(place, ".what-it-does");
  const label = await lettersAt(place, ".press > button");
  assert.ok(text.bottom <= label.top);
  for (const { areInside, overflow } of [text, label]) {
    assert.equal(areInside, true);
    assert.equal(overflow, "visible");
  }
}

test("offers: The longest offer in a narrow window", async () => {
  using server = await startAndConnect(running);
  const longest = {
    id: "a".repeat(200),
    label: "가".repeat(20),
    text: "a".repeat(300),
  };
  server.answers(
    answering({ kind: "said", text: "text" }),
    answering({ kind: "said", text: "long", offer: longest }),
  );
  const { page, chat } = await openWithAChat(running);
  for (const each of [page, chat])
    await each.setViewport({ width: 320, height: 640 });
  await sendFromTheTooltip(page);
  const tooltip = inTheTooltip(page);
  await untilShown(tooltip, { text: "text" });
  const { width } = await boxAt(tooltip, ".sending");
  await sendFromTheTooltip(page);
  for (const place of [tooltip, inTheChat(chat)]) {
    await untilShown(place, { text: "long", does: longest.text });
    await assertSeenWhole(place);
  }
  assert.equal((await boxAt(tooltip, ".sending")).width, width);
  assert.equal(
    await chat.$eval(".log", (log) => log.scrollWidth - log.clientWidth),
    0,
  );
  await pressTheOffer(inTheChat(chat));
  await untilReceived(server, 3);
  assert.equal(server.presses()[0]?.accepts, longest.id);
});

test("offers: Offers that do not fit", async (context) => {
  using server = await startAndConnect(running);
  const see = placeToSee(server);
  const longest = { id: 200, label: 20, text: 300 };
  const wrong = Object.entries(longest).flatMap(([field, length]) =>
    [undefined, "", "  ", "\u200B", "a".repeat(length + 1), 3].map((value) => ({
      ...offer,
      [field]: value,
    })),
  );
  server.answers(answering({ kind: "said", text: "text" }));
  const { page, places } = await openInBoth(running);
  const offers = [
    "word",
    ...wrong,
    ...["one\ntwo", "one\u200Btwo", "one\u202Etwo"].map((label) => ({
      ...offer,
      label,
    })),
  ];
  for (const [count, each] of offers.entries())
    await context.test(JSON.stringify(each).slice(0, 80), async () => {
      const text = `text ${count}` as const;
      server.answers(answering({ kind: "said", text, see, offer: each }));
      await sendMoreWords(inTheTooltip(page));
      for (const place of places)
        await untilShown(place, {
          ...noOffer,
          text,
          refusedOffer,
          seeing: "새 탭에서 보기",
        });
    });
});

test("offers: An offer with the label of a button of pebble", async () => {
  using server = await startAndConnect(running);
  const signIn = `${server.address}/login` as const;
  const label = "보내기";
  server.answers(
    answeringEach({
      changed: answering({ kind: "changed" }),
      failed: answering({ kind: "failed" }),
      "signed-out": answering({ kind: "signed-out", signIn }),
      working,
      words: answering({
        kind: "said",
        text: "text",
        see: placeToSee(server),
        offer: { ...offer, label },
      }),
    }),
  );
  const { page, chat } = await openWithAChat(running);
  for (const words of ["changed", "failed", "signed-out", "working"])
    await sendInTheChat(chat, words);
  await untilShown(inTheChat(chat), { acts: "그만 기다리기" });
  await sendFromTheTooltip(page);
  for (const place of [inTheTooltip(page), inTheChat(chat)]) {
    await untilShown(place, { ...shownOffer, label });
    const button = await elementAt(place, ".press > button");
    const { name } = await button.evaluate((element) => ({
      name: element.ariaLabel,
    }));
    assert.equal(name, "서버의 제안: 보내기");
    const looks = await button.evaluate((element) => {
      const root = element.getRootNode();
      if (!(root instanceof ShadowRoot || root instanceof Document))
        throw new Error("the button is in no document");
      return Array.from(root.querySelectorAll("button"))
        .filter((each) => each.checkVisibility())
        .map((each) => ({
          isOfTheOffer: each === element,
          isDashed: getComputedStyle(each).borderTopStyle === "dashed",
        }));
    });
    assert.ok(looks.length > 2);
    for (const { isOfTheOffer, isDashed } of looks)
      assert.equal(isDashed, isOfTheOffer);
  }
  await sendFromTheTooltip(page, "more words");
  await untilReceived(server, server.received.length + 1);
  assert.deepEqual(server.presses(), []);
  assert.equal(server.bodiesOfTheSendings().at(-1)?.words, "more words");
});

test("offers: New words, another part and Escape", async () => {
  using server = await startAndConnect(running);
  server.answers(
    answering({ kind: "said", text: "text", see: placeToSee(server), offer }),
  );
  const steps = [
    async (place: Place) => {
      await (await elementAt(place, "textarea")).click();
      await place.page.keyboard.type("a");
    },
    async (place: Place) => {
      await (await elementAt(place, ".sending > button")).click();
      await untilShown(place, { sentence: "바꿀 내용을 적어 주세요" });
    },
    async ({ page }: Place) => {
      await page.mouse.click(900, 60);
    },
    async ({ page }: Place) => {
      await page.keyboard.press("Escape");
      await page.mouse.click(900, 20);
    },
  ];
  for (const step of steps) {
    const { places } = await openInBoth(running);
    const [tooltip, chat] = places;
    assert.ok(tooltip && chat);
    await untilShown(tooltip, { ...shownOffer, seeing: "새 탭에서 보기" });
    await step(tooltip);
    await untilShown(tooltip, { ...noOffer, text: "", seeing: "" });
    await untilShown(chat, { ...shownOffer, seeing: "새 탭에서 보기" });
  }
});

async function lookOf(place: Place) {
  return (await place.holder()).evaluate((holder) => {
    const { backgroundColor: surface } = getComputedStyle(
      holder.matches(".tooltip") ? holder : document.documentElement,
    );
    const shown = Array.from(
      holder.querySelectorAll(".offered p, .offered h2, .offered button"),
    ).filter((each) => each.checkVisibility());
    return {
      surface,
      texts: shown.map((each) => {
        const { color, backgroundColor: own } = getComputedStyle(each);
        const isClear = own === "rgba(0, 0, 0, 0)";
        return {
          text: each.textContent,
          color,
          background: isClear ? surface : own,
        };
      }),
      lines: shown.flatMap((each) => {
        if (!(each instanceof HTMLButtonElement)) return [];
        each.focus();
        const { outlineStyle, outlineColor, outlineOffset, outlineWidth } =
          getComputedStyle(each);
        const reach =
          Number.parseFloat(outlineOffset) + Number.parseFloat(outlineWidth);
        const { left, right, bottom, top } = each.getBoundingClientRect();
        const room = (holder.closest(".log") ?? holder).getBoundingClientRect();
        return [
          {
            text: each.textContent,
            style: outlineStyle,
            color: outlineColor,
            isWhole:
              left - reach >= room.left &&
              right + reach <= room.right &&
              top - reach >= room.top &&
              bottom + reach <= room.bottom,
          },
        ];
      }),
    };
  });
}

async function assertItsLook(place: Place) {
  for (const mode of ["light", "dark"]) {
    await place.page.emulateMediaFeatures([
      { name: "prefers-color-scheme", value: mode },
    ]);
    const { surface, texts, lines } = await lookOf(place);
    assert.equal(isLight(surface), mode === "light");
    assert.ok(texts.length > 0);
    for (const { text, color, background } of texts) {
      const contrast = contrastOf(color, background);
      assert.ok(contrast >= 4.5, `${mode} ${text}: ${contrast}`);
    }
    for (const { text, style, color, isWhole } of lines) {
      const contrast = contrastOf(color, surface);
      assert.equal(style, "solid");
      assert.ok(isWhole, `the line around ${text} is cut`);
      assert.ok(contrast >= 3, `${mode} ${text}: ${contrast}`);
    }
  }
}

test("offers: An offer in the light and in the dark mode", async () => {
  using server = await startAndConnect(running);
  const see = placeToSee(server);
  server.answers(
    answeringEach({
      "in the tooltip": answering({ kind: "said", text: "text", see, offer }),
      "in the chat": answering({ kind: "said", text: "text", see, offer }),
      wrong: answering({ kind: "said", text: "text", see: 3, offer: 3 }),
      [offer.id]: working,
    }),
  );
  const { page, chat } = await openWithAChat(running);
  await chat.setViewport({ width: 360, height: 900 });
  await sendFromTheTooltip(page, "wrong");
  for (const place of [inTheTooltip(page), inTheChat(chat)]) {
    await untilShown(place, { refusedAddress, refusedOffer });
    await assertItsLook(place);
  }
  await sendFromTheTooltip(page, "in the tooltip");
  await pressAsSoonAsItIsShown(inTheTooltip(page));
  await untilShown(inTheTooltip(page), { ...shownOffer, refusedPress });
  await assertItsLook(inTheTooltip(page));
  await sendInTheChat(chat, "in the chat");
  await chat.waitForSelector(".request:nth-child(3)");
  await pressAsSoonAsItIsShown(inTheChat(chat));
  await untilShown(inTheChat(chat), { ...shownOffer, refusedPress });
  await assertItsLook(inTheChat(chat));
  await pressTheOffer(inTheChat(chat));
  await untilShown(inTheChat(chat, -2), { pressed: "눌렀어요" });
  await assertItsLook(inTheChat(chat, -2));
});

test("offers: An offer and a refused press for a screen reader", async () => {
  using server = await startAndConnect(running);
  server.answers(answering({ kind: "said", text: "text", offer }));
  const page = await openAndSend(running);
  await pressAsSoonAsItIsShown(inTheTooltip(page));
  const { chat } = await openWithAChat(running);
  await sendInTheChat(chat, "words");
  await pressAsSoonAsItIsShown(inTheChat(chat));
  const places = [
    { place: inTheTooltip(page), role: "status" },
    { place: inTheChat(chat), role: "log" },
  ];
  for (const { place, role } of places) {
    await untilShown(place, { refusedPress });
    const box = await elementAt(place, ".offer");
    const tree = await place.page.accessibility.snapshot({
      root: box,
      interestingOnly: false,
    });
    const read = JSON.stringify(tree);
    const order = [
      `"name":"서버의 제안"`,
      "손님에게 바로 보여요",
      `"name":"서버의 제안: ${offer.label}"`,
      refusedPress,
    ].map((each) => read.indexOf(each));
    assert.ok(!order.includes(-1), read);
    assert.deepEqual(
      order,
      order.toSorted((one, other) => one - other),
    );
    const roles = await box.evaluate((element) =>
      [".what-it-does", ".refused-press"].map(
        (selector) =>
          element
            .querySelector(selector)
            ?.closest('[role="status"], [role="log"]')?.role,
      ),
    );
    assert.deepEqual(roles, [role, "status"]);
  }
});
