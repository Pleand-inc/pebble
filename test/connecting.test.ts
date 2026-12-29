import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import { buildTheExtension } from "pebble/scripts/build-the-extension";
import {
  letChromeGrantWithoutAQuestion,
  loadPebble,
  repository,
  startABrowserWithPebble,
} from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { contrastOf, isLight } from "pebble/test/contrast";
import {
  connectTo,
  draft,
  giveTheAccessTo,
  letChromeGiveTheAccessTo,
  openTheShop,
  turnOnWithTheDraft,
} from "pebble/test/draft-of-a-server";
import {
  connect,
  connected,
  connectIn,
  disconnect,
  openTheOptions,
  press,
  shownInTheOptions,
  untilTheOptionsSay,
  writeAnAddress,
} from "pebble/test/options-of-pebble";
import { eventually } from "pebble/test/pebble-in-a-page";
import { openAndSend, untilTold } from "pebble/test/sending-in-a-page";
import { answering, startAServer } from "pebble/test/server-for-pebble";
import { untilThePageShows } from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const cleared = "연결을 해제했어요";

function accessIn(page: Page) {
  return page.evaluate(async () => {
    const { origins = [] } = await chrome.permissions.getAll();
    return origins;
  });
}

async function addressKeptBy(kept: BrowserWithPebble) {
  const page = await openTheOptions(kept);
  const { written } = await shownInTheOptions(page);
  await page.close();
  return written;
}

function answerTheQuestionOfChrome(page: Page, isGranted: boolean) {
  return page.evaluate((granted) => {
    const asked = new Array<string>();
    Object.assign(globalThis, { asked });
    chrome.permissions.request = async ({ origins = [] }) => {
      asked.push(...origins);
      return granted;
    };
  }, isGranted);
}

test("connecting: An address with more than an origin", async () => {
  const page = await openTheOptions(running);
  await connectIn(page, "https://example.com/path/page?query=1#fragment");
  const { sentence, written } = await shownInTheOptions(page);
  assert.deepEqual(
    { sentence, written },
    { sentence: connected, written: "https://example.com" },
  );
  assert.equal(await addressKeptBy(running), "https://example.com");
});

test("connecting: Another server in place of the first", async () => {
  using first = await startAServer();
  using second = await startAServer();
  second.answers(answering({ kind: "said", text: "second" }));
  await connect(running, first.address);
  await connect(running, second.address);
  const page = await openAndSend(running);
  await untilTold(page, { text: "second" });
  assert.equal(second.sendings().length, 1);
  assert.equal(first.received.length, 0);
});

test("connecting: The browser starts again", async () => {
  const temporary = mkdtempSync(join(tmpdir(), "pebble-again-"));
  const [folder, profile] = [
    join(temporary, "extension"),
    join(temporary, "profile"),
  ];
  await buildTheExtension(repository, folder);
  try {
    const first = await loadPebble(folder, profile);
    await letChromeGrantWithoutAQuestion(first.browser, first.extension);
    await connectIn(await openTheOptions(first), "https://example.com");
    await first.browser.close();

    const second = await loadPebble(folder, profile);
    const again = await openTheOptions(second);
    const { written } = await shownInTheOptions(again);
    await second.browser.close();
    assert.equal(written, "https://example.com");
  } finally {
    rmSync(temporary, { recursive: true, force: true, maxRetries: 5 });
  }
});

test("connecting: Addresses that are taken", async () => {
  await letChromeGiveTheAccessTo(running, "http://localhost:3000");
  const page = await openTheOptions(running);
  for (const address of [
    "https://example.com",
    "https://example.com:8443",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]) {
    await connectIn(page, address);
    assert.equal(await addressKeptBy(running), address);
  }
});

test("connecting: Addresses that are refused", async () => {
  await connect(running, "https://example.com");
  const page = await openTheOptions(running);
  await answerTheQuestionOfChrome(page, true);
  for (const address of [
    "",
    "example.com",
    "http://example.com",
    "https://*",
    "https://*.example.com",
    "ftp://example.com",
    "chrome://version",
  ]) {
    await page.$eval("output", (output) => output.replaceChildren());
    await writeAnAddress(page, address);
    await press(page, "연결");
    await untilTheOptionsSay(page, "https://로 시작하는 주소를 적어 주세요");
  }
  assert.deepEqual(await page.evaluate("asked"), []);
  assert.equal(await addressKeptBy(running), "https://example.com");
});

test("connecting: The access of a server that is changed", async () => {
  const page = await openTheOptions(running);
  await connectIn(page, "https://example.com");
  assert.deepEqual(await accessIn(page), ["https://example.com:443/*"]);
  await connectIn(page, "http://127.0.0.1:3000");
  await eventually(async () => {
    assert.deepEqual(await accessIn(page), ["http://127.0.0.1:3000/*"]);
  });
});

test("connecting: The access to a page and another server", async () => {
  using server = await connectTo(running, draft());
  await giveTheAccessTo(running, running.shop);
  const options = await openTheOptions(running);
  await connectIn(options, server.address);
  assert.deepEqual(
    (await accessIn(options)).toSorted(),
    [`${server.address}/*`, `${running.shop}/*`].toSorted(),
  );
  using other = await connectTo(running, draft());
  await eventually(async () => {
    assert.deepEqual(await accessIn(options), [`${other.address}/*`]);
  });
  const page = await openTheShop(running);
  await turnOnWithTheDraft(running, page, other);
  await untilThePageShows(page, { acts: ["허용", "닫기"] });
});

test("connecting: The person refuses the access", async () => {
  const page = await openTheOptions(running);
  await connectIn(page, "https://example.com");
  const access = await accessIn(page);
  await answerTheQuestionOfChrome(page, false);
  await writeAnAddress(page, "https://example.org");
  await press(page, "연결");
  await untilTheOptionsSay(page, "접근을 허용하지 않아서 연결하지 못했어요");
  assert.deepEqual(await page.evaluate("asked"), ["https://example.org:443/*"]);
  assert.equal(await addressKeptBy(running), "https://example.com");
  assert.deepEqual(await accessIn(page), access);
});

test("connecting: A manifest that holds the host of the server", async () => {
  using server = await startAServer();
  const holding = await startABrowserWithPebble(["http://127.0.0.1/*"]);
  try {
    server.answers(answering({ kind: "said", text: "text" }));
    await holding.browser.setCookie({
      name: "person",
      value: "one",
      domain: "127.0.0.1",
      httpOnly: true,
    });
    const options = await openTheOptions(holding);
    await connectIn(options, server.address);
    await untilTold(await openAndSend(holding), { text: "text" });
    assert.equal(server.sendings()[0]?.words, "words");
    const { cookie, origin } = server.received[0]?.headers ?? {};
    assert.equal(cookie, "person=one");
    assert.equal(origin, `chrome-extension://${holding.extension.id}`);

    await press(options, "연결 해제");
    await untilTheOptionsSay(options, cleared);
    await untilTold(await openAndSend(holding), {
      sentence: "연결된 서버가 없어서 보내지 못했어요",
    });
    assert.equal(server.received.length, 1);
  } finally {
    await holding.close();
  }
});

test("connecting: The address is cleared", async () => {
  using server = await startAServer();
  await disconnect(running);
  const page = await openTheOptions(running);
  assert.deepEqual((await shownInTheOptions(page)).buttons, ["연결"]);
  await connectIn(page, server.address);
  assert.deepEqual((await shownInTheOptions(page)).buttons, [
    "연결",
    "연결 해제",
  ]);
  await press(page, "연결 해제");
  await untilTheOptionsSay(page, cleared);
  const { written, buttons } = await shownInTheOptions(page);
  assert.deepEqual({ written, buttons }, { written: "", buttons: ["연결"] });
  assert.deepEqual(await accessIn(page), []);
  await untilTold(await openAndSend(running), {
    sentence: "연결된 서버가 없어서 보내지 못했어요",
  });
  assert.equal(server.received.length, 0);
});

test("connecting: The options before and after a server is connected", async () => {
  await disconnect(running);
  const page = await openTheOptions(running);
  const assertThatItIsSaid = async () => {
    const { whatGoesOut, boxes } = await shownInTheOptions(page);
    assert.equal(
      whatGoesOut,
      "pebble을 켜면 페이지 주소가 이 서버로 가요. 보내기를 누르면 고른 부분과 적은 내용, 화면에 있는 글과 모양도 가요. 이 서버에 로그인한 계정으로 보내요",
    );
    assert.ok(boxes.whatGoesOut && boxes.field);
    const { y, height } = boxes.whatGoesOut;
    assert.ok(y + height <= boxes.field.y);
  };
  await assertThatItIsSaid();
  await connectIn(page, "https://example.com");
  await assertThatItIsSaid();
});

test("connecting: Light and dark options in a narrow window", async () => {
  const page = await openTheOptions(running);
  await page.setViewport({ width: 320, height: 640 });
  await connectIn(page, "https://example.com");
  const lookOf = (selector: string) =>
    page.$eval(selector, (element) => {
      const { color, backgroundColor } = getComputedStyle(element);
      return { color, backgroundColor };
    });
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMediaFeatures([
      { name: "prefers-color-scheme", value: mode },
    ]);
    const { backgroundColor } = await lookOf("html");
    assert.equal(isLight(backgroundColor), mode === "light");
    for (const text of ["h1", "p", "label", "output"]) {
      const { color } = await lookOf(text);
      const contrast = contrastOf(color, backgroundColor);
      assert.ok(contrast >= 4.5, `${mode} ${text}: ${contrast}`);
    }
    for (const text of ["input", "button", "button + button"]) {
      const look = await lookOf(text);
      const contrast = contrastOf(look.color, look.backgroundColor);
      assert.ok(contrast >= 4.5, `${mode} ${text}: ${contrast}`);
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
  }
});

test("connecting: A sentence comes in the options", async () => {
  await disconnect(running);
  const page = await openTheOptions(running);
  const placesIn = async () => {
    const { field, connecting } = (await shownInTheOptions(page)).boxes;
    assert.ok(field && connecting);
    return { field, connecting };
  };
  for (const width of [1000, 320]) {
    await page.setViewport({ width, height: 640 });
    const places = await placesIn();
    await connectIn(page, "https://example.com");
    assert.deepEqual(await placesIn(), places);
    await press(page, "연결 해제");
    await untilTheOptionsSay(page, cleared);
    assert.deepEqual(await placesIn(), places);
  }
});
