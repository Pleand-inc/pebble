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
  listOfProducts,
  look,
  move,
  openTheShop,
  openWithADraft,
  openWithTheAccess,
  pathOfTheShop,
  red,
  redPart,
  remove,
  text,
  turnOnWithTheDraft,
  untilTheDraftWasAskedFor,
} from "pebble/test/draft-of-a-server";
import { disconnect } from "pebble/test/options-of-pebble";
import {
  click,
  pageOf,
  pressTheActionIn,
  pressTheButton,
} from "pebble/test/pebble-in-a-page";
import { assertNothingArrives } from "pebble/test/sending-in-a-page";
import { heldBack } from "pebble/test/server-for-pebble";
import {
  looksOf,
  openTheList,
  toolsIn,
  toolsOfADraft,
  untilItLooks,
  untilItReads,
  untilThePageShows,
  usualTools,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

beforeEach(() => running.closeThePagesOfTheShops());

after(() => running.close());

const blue = "rgb(0, 0, 200)";
const green = "rgb(0, 120, 0)";

async function sendAbout(page: Page, selector: string) {
  await page.bringToFront();
  await click(page, selector);
  await page.keyboard.type("words");
  await pressTheButton(page);
}

function markTheLoad(page: Page) {
  return page.evaluate("var isTheFirstLoad = true");
}

async function assertNotLoadedAgain(page: Page) {
  assert.equal(await page.evaluate("typeof isTheFirstLoad"), "boolean");
}

function bodyOf(page: Page) {
  return page.$eval("body", (body) => {
    const copy = body.cloneNode(true);
    if (!(copy instanceof HTMLElement)) return "";
    for (const each of copy.querySelectorAll("script")) each.remove();
    return copy.innerHTML;
  });
}

function childrenOf(page: Page, selector: string) {
  return page.$eval(selector, ({ children }) =>
    Array.from(children, ({ id }) => id).filter((id) => id !== ""),
  );
}

test("drawing: A change of the looks", async () => {
  const html = pageOf(
    '<p class="name" id="one">one</p><p class="name" id="two">two</p><p id="part">part</p>',
  );
  using shop = await openWithADraft(running, draft(), html);
  const { server, page } = shop;
  const second = await openTheShop(running, html);
  await turnOnWithTheDraft(running, second, server);
  await markTheLoad(page);
  server.answers(
    changing(
      draft(
        [
          change([
            look(".name", { color: red, padding: "9px" }),
            look("#part", { color: blue }, { within: "(max-width: 600px)" }),
          ]),
        ],
        { revision: 2 },
      ),
    ),
  );
  await sendAbout(page, "#part");
  for (const each of [page, second])
    for (const part of ["#one", "#two"])
      await untilItLooks(each, part, { color: red, "padding-left": "9px" });
  assert.equal(await looksOf(page, "#part", "color"), black);
  await page.setViewport({ width: 500, height: 800 });
  await untilItLooks(page, "#part", { color: blue });
  await assertNotLoadedAgain(page);
});

test("drawing: A change of a text and of an image", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([
        text("#part", "first words", "new words"),
        image("#picture", "/cup.png", "/cups.png"),
      ]),
    ]),
    pageOf(
      '<p id="part"> first  words <a href="/a">link</a> last words</p><img id="picture" src="/cup.png" srcset="/cup-2.png 2x" alt="">',
    ),
  );
  const { page } = shop;
  await untilItReads(page, "#part", " new words link last words");
  assert.equal(
    await page.$eval("#part", ({ innerHTML }) => innerHTML),
    ' new words <a href="/a">link</a> last words',
  );
  assert.match(
    await page.$eval("#picture", (picture) =>
      picture instanceof HTMLImageElement ? picture.currentSrc : "",
    ),
    /\/cups\.png$/u,
  );
});

const sections = pageOf(
  `<main id="main"><section id="one">one</section><section id="two">two</section><section id="three">three</section></main><footer id="foot"><p id="last">last</p></footer>`,
  "",
  'var presses = 0; three.addEventListener("click", () => { presses += 1; });',
);

test("drawing: An element that moves and one that is taken out", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([
        move("#three", "#main", "#one"),
        move("#one", "#foot"),
        remove("#two"),
      ]),
    ]),
    sections,
  );
  const { page } = shop;
  assert.deepEqual(await childrenOf(page, "#main"), ["three"]);
  assert.deepEqual(await childrenOf(page, "#foot"), ["last", "one"]);
  assert.equal(await page.$("#two"), null);
  await page.evaluate("three.click()");
  assert.equal(await page.evaluate("presses"), 1);
});

test("drawing: The person turns pebble on", async () => {
  const server = await connectTo(running, draft([change([redPart])]));
  using _ = server;
  const page = await openTheShop(running, undefined, "?color=red&page=2");
  await pressTheActionIn(page, running.extension);
  await untilItLooks(page, "#part", { color: red });
  await pause(500);
  assert.deepEqual(
    server.receivedAboutTheDraft.map(({ path, body }) => ({ path, body })),
    [{ path: "/pebble/v1/kept", body: { page: page.url() } }],
  );
});

test("drawing: The draft changed while the page was loaded", async () => {
  using shop = await openWithTheAccess(running, draft([change([redPart])]));
  const { server, page } = shop;
  await untilItLooks(page, "#part", { color: red });
  server.answersAboutTheDraft(
    keeping(
      draft([change([redPart]), change([look("#other", { color: blue })])], {
        revision: 2,
      }),
    ),
  );
  await page.reload();
  await untilItLooks(page, "#part", { color: red });
  await untilItLooks(page, "#other", { color: blue });
  await pause(500);
  assert.equal(server.receivedAboutTheDraft.length, 2);
});

const pageOfAProduct = `<!doctype html><html><head><meta charset="utf-8"><meta property="product:productId" content="12"><meta property="og:title" content="컵 - 가게"><title>컵</title></head><body><div class="headingArea"><h1>컵</h1></div><div class="xans-product-detaildesign"><table><tr><th>상품명</th><td>컵</td></tr><tr><th>소비자가</th><td>15,000원</td></tr><tr><th>판매가</th><td><strong id="span_product_price_text">10,000원</strong></td></tr><tr><th>상품요약정보</th><td>손으로 만들어요</td></tr></table></div></body></html>`;

test("drawing: A change of a product", async () => {
  const server = await connectTo(
    running,
    draft([
      change([
        {
          target: "product",
          number: 12,
          name: "큰 컵",
          price: 12_900,
          summary: "손에 잘 잡혀요",
        },
      ]),
    ]),
  );
  using _ = server;
  const page = await openTheShop(
    running,
    pageOf(`${listOfProducts("new")}${listOfProducts("best")}`),
  );
  const listed = await bodyOf(page);
  const changed = listed
    .replaceAll("<span>컵</span>", "<span>큰 컵</span>")
    .replaceAll(
      /(<li id="anchorBoxId_12">.*?)10,000원(.*?)손으로 만들어요/gu,
      (_all, start: string, between: string) =>
        `${start}12,900원${between}손에 잘 잡혀요` as const,
    );
  assert.notEqual(changed, listed);
  await turnOnWithTheDraft(running, page, server);
  await untilItReads(page, "#new .name a", "상품명 : 큰 컵");
  assert.equal(await bodyOf(page), changed);

  await page.goto(
    running.putAt("/product/%EC%BB%B5/12/", whole(pageOfAProduct)),
  );
  await turnOnWithTheDraft(running, page, server);
  await untilItReads(page, "h1", "큰 컵");
  assert.deepEqual(
    await page.$$eval("td", (cells) => cells.map((each) => each.textContent)),
    ["큰 컵", "15,000원", "12,900원", "손에 잘 잡혀요"],
  );
});

test("drawing: Looks that meet", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([look("#a #b #part", { color: blue })]),
      change([look("p", { color: red })]),
    ]),
    pageOf(
      '<div id="a"><div id="b"><p id="part">part</p></div></div>',
      "#part { color: green !important }",
    ),
  );
  await untilItLooks(shop.page, "#part", { color: red });
});

test("drawing: A look in the attribute of an element", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([look("p", { color: red })])]),
    pageOf(
      `<p id="one" style="color: ${blue}">one</p><p id="two" style="color: ${blue} !important">two</p>`,
    ),
  );
  await untilItLooks(shop.page, "#one", { color: red });
  await untilItLooks(shop.page, "#two", { color: blue });
});

function productNamed(name: string) {
  return { target: "product", number: 12, name };
}

test("drawing: Texts, images and places that meet", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([
        text("#title", "Cups", "one"),
        image("#picture", "/cup.png", "/one.png"),
        productNamed("one"),
        remove("#moving"),
      ]),
      change([
        text("#title", "Cups", "two"),
        image("#picture", "/cup.png", "/two.png"),
        productNamed("two"),
        move("#moving", "#foot"),
      ]),
    ]),
    pageOf(
      `<h1 id="title">Cups</h1><img id="picture" src="/cup.png" alt=""><p id="moving">moving</p>${listOfProducts("list")}<footer id="foot"></footer>`,
    ),
  );
  const { page } = shop;
  await untilItReads(page, "#title", "two");
  await untilItReads(page, "#anchorBoxId_12 .name a", "상품명 : two");
  assert.equal(
    await page.$eval("#picture", (each) => each.getAttribute("src")),
    "/two.png",
  );
  assert.deepEqual(await childrenOf(page, "#foot"), ["moving"]);
});

function onPages(pages?: string[]) {
  return { reach: "page", pages };
}

test("drawing: A look of one kind of page", async () => {
  const server = await connectTo(
    running,
    draft([
      change([
        look("#part", { color: red }),
        look("#part", { "font-size": "20px" }, onPages(["/shelf", "/list/*"])),
        look("#part", { "font-size": "30px" }, onPages(["/목록/:name"])),
        look("#part", { "font-size": "40px" }, onPages()),
      ]),
    ]),
  );
  using _ = server;
  const page = await running.browser.newPage();
  const html = whole(pageOf('<p id="part">part</p>', "p { font-size: 16px }"));
  for (const [path, query, size] of [
    ["/shelf", "", "20px"],
    ["/list/cups", "", "20px"],
    ["/%EB%AA%A9%EB%A1%9D/%EC%BB%B5", "", "30px"],
    [pathOfTheShop, "?another=query", "40px"],
    ["/elsewhere", "", "16px"],
  ] as const) {
    await page.goto(`${running.putAt(path, html)}${query}`);
    await turnOnWithTheDraft(running, page, server);
    await untilItLooks(page, "#part", { color: red, "font-size": size });
  }
});

test("drawing: Values that hold more than one thing", async () => {
  const closing = "} html { display: none } p {";
  const markup = '<img src="/came.png"><script>var came = true</script>';
  using shop = await openWithADraft(
    running,
    draft([
      change([
        look(`p ${closing}`, { color: blue }),
        look("#part", { color: blue }, { within: `all ${closing}` }),
        look("#part", { color: `blue ${closing}` }),
        look("#part", { color: "blue; display: none" }),
        text("#part", "part", markup),
      ]),
    ]),
  );
  const { page } = shop;
  const asked = new Array<string>();
  page.on("request", (request) => {
    asked.push(request.url());
  });
  await untilItReads(page, "#part", markup);
  await pause(500);
  assert.equal(await looksOf(page, "html", "display"), "block");
  assert.equal(await looksOf(page, "#part", "display"), "block");
  assert.equal(await looksOf(page, "#part", "color"), black);
  assert.equal(await page.$("#part *"), null);
  assert.equal(await page.evaluate("typeof came"), "undefined");
  assert.deepEqual(asked, []);
});

test("drawing: States that cannot be read", async () => {
  using shop = await openWithTheAccess(
    running,
    draft([
      change([
        { target: "sound", selector: "#part", reach: "everywhere" },
        { target: "text", selector: "#part", to: "new", reach: "everywhere" },
        look("#part[", { color: blue }),
        look("#part", { color: blue }, { within: "wide and narrow" }),
        look("#part", { color: blue }, { reach: "page", pages: ["/(("] }),
        look("#part", { color: "bluish", "padding-left": "9px" }),
        look("#other", { color: red }),
      ]),
    ]),
  );
  const { page } = shop;
  const sentence = "그리지 못한 변경이 있어요. 모두 6곳이에요";
  await untilItLooks(page, "#other", { color: red });
  await untilItLooks(page, "#part", { color: black, "padding-left": "9px" });
  await untilThePageShows(page, { hint: sentence });
  await openTheList(page);
  assert.equal((await toolsIn(page)).list?.leftOut, sentence);
  await click(page, "#part");
  await page.keyboard.press("Escape");
  assert.equal((await toolsIn(page)).hint, "바꿀 곳을 눌러 주세요");
});

test("drawing: A selector that finds nothing", async () => {
  using shop = await openWithTheAccess(
    running,
    draft([change([look("#nowhere", { color: blue }), redPart])]),
  );
  const { page } = shop;
  await untilItLooks(page, "#part", { color: red });
  await openTheList(page);
  const { hint, list } = await toolsIn(page);
  assert.equal(hint, "바꿀 곳을 눌러 주세요");
  assert.equal(list?.leftOut, "");
});

const everyKind = [
  look("#part", { color: red }),
  look("div > p:nth-child(2)", { "padding-left": "9px" }),
  text("#title", "Cups", "컵"),
  image("#picture", "/cup.png", "/cups.png"),
  move("#moving", "#foot"),
  remove("#gone"),
  { target: "product", number: 12, name: "큰 컵" },
];

const pageOfEveryKind = pageOf(
  `<main id="main"><h1 id="title">Cups</h1><img id="picture" src="/cup.png" srcset="/cup.png 2x" alt=""><div><p id="gone">gone</p><p id="part">part</p></div><p id="moving">moving</p>${listOfProducts("list")}<div id="foot"><i>foot</i></div></main>`,
);

const readTheDraft = `[
  getComputedStyle(document.querySelector("#part")).color,
  getComputedStyle(document.querySelector("#part")).paddingLeft,
  document.querySelector("#title").textContent,
  document.querySelector("#picture").getAttribute("src"),
  document.querySelector("#foot").lastElementChild.id,
  document.querySelector("#gone") === null,
  document.querySelector("#anchorBoxId_12 .name a").textContent,
].join(", ")`;

const drawnDraft = `${red}, 9px, 컵, /cups.png, moving, true, 상품명 : 큰 컵`;

const watchThePictures = `
  var pictures = new Set();
  (function watch() {
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => pictures.add(${readTheDraft});
      channel.port2.postMessage("");
      watch();
    });
  })();`;

async function openWithEveryKind() {
  const shop = await openWithADraft(
    running,
    draft([change(everyKind)]),
    pageOfEveryKind,
  );
  assert.equal(await shop.page.evaluate(readTheDraft), drawnDraft);
  await shop.page.evaluate(watchThePictures);
  await pause(200);
  return shop;
}

function picturesOf(page: Page) {
  return page.evaluate("Array.from(pictures)");
}

test("drawing: A list that is drawn again", async () => {
  const original = pageOfEveryKind.replace(/^.*<body>|<script>.*$/gu, "");
  using shop = await openWithEveryKind();
  const { page } = shop;
  for (let count = 0; count < 3; count += 1) {
    await page.evaluate((html) => {
      const holder = document.createElement("div");
      holder.innerHTML = html;
      document.querySelector("#main")?.replaceWith(...holder.children);
    }, original);
    await pause(200);
    assert.equal(await page.evaluate(readTheDraft), drawnDraft);
  }
  assert.deepEqual(await picturesOf(page), [drawnDraft]);
});

test("drawing: A page that writes over the draft", async () => {
  using shop = await openWithEveryKind();
  const { page } = shop;
  await page.evaluate(`{
    title.textContent = "Cups";
    picture.src = "/cup.png";
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("#title { color: ${green} }");
    document.adoptedStyleSheets = [sheet];
  }`);
  await pause(300);
  assert.equal(await page.evaluate(readTheDraft), drawnDraft);
  assert.deepEqual(await picturesOf(page), [drawnDraft]);
  assert.equal(await looksOf(page, "#title", "color"), green);
});

test("drawing: A page that always puts its text back", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([text("#part", "part", "new")])]),
    pageOf(
      '<p id="part">part</p><button id="button">button</button>',
      "",
      `new MutationObserver(() => { if (part.textContent !== "part") part.textContent = "part"; }).observe(part, { childList: true, characterData: true, subtree: true }); var presses = 0; button.addEventListener("click", () => { presses += 1; });`,
    ),
  );
  const { page } = shop;
  await page.keyboard.press("Escape");
  await click(page, "#button");
  assert.equal(await page.evaluate("presses"), 1);
});

test("drawing: A look after an element before it was taken out", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([look("section:nth-child(3)", { color: red })]),
      change([remove("section:nth-child(2)")]),
      change([move("section:nth-child(3)", "#main", "section:nth-child(1)")]),
      change([text("section:nth-child(3)", "three", "new")]),
    ]),
    sections,
  );
  const { page } = shop;
  await untilItReads(page, "#three", "new");
  assert.deepEqual(await childrenOf(page, "#main"), ["three", "one"]);
  assert.equal(await looksOf(page, "#three", "color"), red);
  assert.equal(await looksOf(page, "#one", "color"), black);
  assert.equal(await page.$eval("#one", (one) => one.textContent), "one");
});

test("drawing: A look of an image that has another address", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([image("#picture", "/cup.png", "/cups.png")]),
      change([look('img[src="/cup.png"]', { color: red })]),
    ]),
    pageOf('<img id="picture" src="/cup.png" alt="">'),
  );
  const { page } = shop;
  await untilItLooks(page, "#picture", { color: red });
  assert.equal(
    await page.$eval("#picture", (each) => each.getAttribute("src")),
    "/cups.png",
  );
});

test("drawing: Answers that arrive in another order", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  const { letGo, until } = heldBack();
  server.answers(
    until(
      changing(
        draft([change([look("#part", { color: blue })])], { revision: 4 }),
        { text: "older" },
      ),
    ),
    changing(draft([change([redPart])], { revision: 5 }), { text: "newer" }),
  );
  const chat = await openTheChat(running, page);
  await sendInTheChat(chat, "one");
  await untilTheChatTells(chat, [{ isWaiting: true }]);
  await sendInTheChat(chat, "two");
  await untilTheChatTells(chat, [{}, { text: "newer" }]);
  await untilItLooks(page, "#part", { color: red });
  letGo();
  await untilTheChatTells(chat, [{ text: "older" }, {}]);
  await pause(300);
  assert.equal(await looksOf(page, "#part", "color"), red);
  await openTheList(page);
  assert.equal((await toolsIn(page)).list?.changes.length, 1);
});

test("drawing: The site took a change", async () => {
  using shop = await openWithADraft(
    running,
    draft([
      change([remove("section:nth-child(2)")], {
        merged: "2026-12-29T05:30:00Z",
      }),
      change([look("#one", { color: red })]),
    ]),
    sections,
  );
  const { page } = shop;
  await untilItLooks(page, "#one", { color: red });
  assert.deepEqual(await childrenOf(page, "#main"), ["one", "two", "three"]);
});

test("drawing: Turned off with each kind of state", async () => {
  const server = await connectTo(running, draft([change(everyKind)]));
  using _ = server;
  const page = await openTheShop(running, pageOfEveryKind);
  const lookOfThePage = () =>
    page.evaluate(() => ({
      html: document.documentElement.outerHTML,
      styles: Array.from(document.querySelectorAll("*"), (each) => {
        const style = getComputedStyle(each);
        return Array.from(style, (name) => style.getPropertyValue(name)).join();
      }),
    }));
  const original = await lookOfThePage();
  await turnOnWithTheDraft(running, page, server);
  assert.equal(await page.evaluate(readTheDraft), drawnDraft);
  await pressTheActionIn(page, running.extension);
  assert.deepEqual(await lookOfThePage(), original);
  await page.evaluate('title.textContent = "Plates"');
  await pause(200);
  assert.equal(await page.evaluate("title.textContent"), "Plates");
});

test("drawing: A draft beside a page of another address", async () => {
  using shop = await openWithADraft(running, draft());
  const { server, page } = shop;
  const other = await running.browser.newPage();
  await other.goto(`${running.anotherShop}${pathOfTheShop}`);
  await turnOnWithTheDraft(running, other, server);
  server.answers(changing(draft([change([redPart])], { revision: 2 })));
  await sendAbout(page, "#part");
  await untilItLooks(page, "#part", { color: red });
  await pause(300);
  assert.equal(await looksOf(other, "#part", "color"), black);
  await other.close();
});

test("drawing: The server is cleared", async () => {
  using shop = await openWithADraft(running, draft([change([redPart])]));
  const { server, page } = shop;
  const second = await openTheShop(running);
  await turnOnWithTheDraft(running, second, server);
  for (const each of [page, second]) {
    await untilItLooks(each, "#part", { color: red });
    assert.deepEqual((await toolsIn(each)).tools, [...toolsOfADraft, "반영 1"]);
  }
  await disconnect(running);
  for (const each of [page, second]) {
    await untilItLooks(each, "#part", { color: black });
    await untilThePageShows(each, { tools: usualTools });
  }
  await assertNothingArrives(server);
});

test("drawing: Another server is connected", async () => {
  using shop = await openWithADraft(
    running,
    draft([change([redPart])], { revision: 9 }),
  );
  const { page } = shop;
  await untilItLooks(page, "#part", { color: red });
  using other = await connectTo(
    running,
    draft([change([look("#other", { color: blue })])]),
  );
  await untilTheDraftWasAskedFor(page, other);
  await untilItLooks(page, "#other", { color: blue });
  assert.equal(await looksOf(page, "#part", "color"), black);
});
