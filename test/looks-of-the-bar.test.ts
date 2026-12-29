import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import type { Box } from "pebble/src/boxes";
import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { contrastOf, isLight } from "pebble/test/contrast";
import {
  change,
  draft,
  look,
  openWithADraft,
  red,
  redPart,
  talk,
} from "pebble/test/draft-of-a-server";
import { buttonOfPebble, pageOf } from "pebble/test/pebble-in-a-page";
import {
  openTheList,
  rootOfPebble,
  toolsIn,
} from "pebble/test/what-stands-on-the-page";
import type { Page } from "puppeteer-core";

let running: BrowserWithPebble;

before(async () => {
  running = await startABrowserWithPebble();
});

after(() => running.close());

const kept = draft(
  [
    change([redPart], { name: "문단", by: "나" }),
    change([{ target: "sound" }], { name: "글" }),
  ],
  {
    talks: [talk()],
    whyNoOffer: "관리자만 반영할 수 있어요",
    merge: {
      state: "stopped",
      steps: [
        { text: "올리기", state: "done" },
        { text: "확인", state: "failed" },
      ],
      text: "올리다가 멈췄어요",
      offer: { id: "go-on", label: "이어서 반영", text: "남은 것을 반영해요" },
    },
  },
);

async function lookOfWhatStands(page: Page) {
  await page.bringToFront();
  const bar = await rootOfPebble(page);
  return bar.evaluate((element) => {
    const root = element.getRootNode();
    if (!(root instanceof ShadowRoot)) return [];
    const noColor = "rgba(0, 0, 0, 0)";
    const behind = (each: Element) =>
      Array.from(root.querySelectorAll("*"))
        .filter((around) => around.contains(each))
        .map((around) => getComputedStyle(around).backgroundColor)
        .findLast((color) => color !== noColor) ?? noColor;
    return Array.from(root.querySelectorAll(".foot *, .pins *"))
      .filter((each) => each.checkVisibility())
      .map((each) => {
        const { x, y, width, height } = each.getBoundingClientRect();
        const style = getComputedStyle(each);
        return {
          is: `${each.localName} ${each.getAttribute("class") ?? ""} ${each.ariaLabel ?? ""}`,
          stands: each.matches(".foot > *, .bar > button, .name"),
          isAButtonOfTheBar: each.matches(".bar > button"),
          isADrawing: each.localName === "svg",
          isAText: Array.from(each.childNodes).some(
            (node) => node instanceof Text && node.data.trim() !== "",
          ),
          color: style.color,
          behind: behind(each),
          box: { x, y, width, height },
          style: Array.from(style, (name) => style.getPropertyValue(name)),
        };
      });
  });
}

async function focusTheNextButton(page: Page) {
  for (let count = 0; count < 12; count += 1) {
    await page.keyboard.press("Tab");
    if ((await toolsIn(page)).focused === "되돌리기") return;
  }
  assert.fail("the button does not get the focus");
}

test("bar: Light and dark in a narrow window", async () => {
  using shop = await openWithADraft(running, kept);
  const { page } = shop;
  const assertTheLook = async (mode: string, width: Box["width"]) => {
    const all = await lookOfWhatStands(page);
    assert.equal(all.filter((each) => each.isAButtonOfTheBar).length, 5);
    for (const { is, stands, isAButtonOfTheBar, ...each } of all) {
      const { box, color, behind, isADrawing, isAText } = each;
      const at = `${mode} ${width} ${is}`;
      if (stands)
        assert.ok(
          box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= width &&
            box.y + box.height <= 800,
          `${at}: ${JSON.stringify(box)}`,
        );
      if (isAButtonOfTheBar)
        assert.deepEqual([box.width, box.height], [44, 44], at);
      const contrast = contrastOf(color, behind);
      if (isAText) assert.ok(contrast >= 4.5, `${at}: ${contrast}`);
      if (isADrawing) assert.ok(contrast >= 3, `${at}: ${contrast}`);
    }
    for (const surface of all.filter(({ is }) =>
      /^(?:form bar|div list) /u.test(is),
    ))
      assert.equal(isLight(surface.behind), mode === "light", surface.is);
  };
  await focusTheNextButton(page);
  const pointed = await buttonOfPebble(page, "처음 화면 보기");
  const assertInEachWindow = async () => {
    for (const width of [1000, 390, 320])
      for (const mode of ["light", "dark"]) {
        await page.setViewport({ width, height: 800 });
        await page.emulateMediaFeatures([
          { name: "prefers-color-scheme", value: mode },
        ]);
        await pointed.hover();
        await assertTheLook(mode, width);
      }
  };
  assert.notEqual((await toolsIn(page)).hint, "");
  await assertInEachWindow();
  await openTheList(page);
  assert.ok((await toolsIn(page)).list);
  await assertInEachWindow();
});

const partAtItsPlace =
  "position: absolute !important; left: 40px !important; top: 60px !important; width: 200px !important; height: 80px !important; margin: 0 !important; padding: 0 !important; border: 0 !important; display: block !important";

const partsOfThePage = `<p id="part" style="${partAtItsPlace}">part</p><p id="other">other</p><form><button>button</button><svg></svg><ol><li>one</li></ol></form>`;

const rulesForEveryElement =
  "* { font: italic 700 31px/3 monospace !important; color: rgb(0, 120, 0) !important; margin: 13px !important; padding: 7px !important; display: inline-block !important; width: 77px !important; height: 33px !important; background: rgb(250, 250, 0) !important; border: 5px dotted !important; opacity: 0.5 !important }";

function lookOfThePage(page: Page) {
  return page.$$eval("p, form, button, svg, ol, li", (elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return Object.fromEntries(
        Array.from(style, (name) => [name, style.getPropertyValue(name)]),
      );
    }),
  );
}

test("bar: A page with rules for every element beside the bar", async () => {
  const looks = new Array<Awaited<ReturnType<typeof lookOfWhatStands>>>();
  const talks = [talk()];
  for (const [style, states] of [
    ["", []],
    [rulesForEveryElement, [look("*", { color: red })]],
  ] as const) {
    using shop = await openWithADraft(
      running,
      draft([change([...states])], { talks }),
      pageOf(partsOfThePage, style),
    );
    const { page } = shop;
    await openTheList(page);
    await page.mouse.move(500, 300);
    const { hint, pins, list } = await toolsIn(page);
    assert.ok(hint !== "" && pins.length === 1 && list);
    looks.push(await lookOfWhatStands(page));
    if (style === "") continue;
    const without = await running.open(pageOf(partsOfThePage, style));
    const ofTheSheet = await lookOfThePage(without);
    assert.deepEqual(
      (await lookOfThePage(page)).map(({ color }) => color),
      ofTheSheet.map(() => red),
    );
    const withoutColors = (all: typeof ofTheSheet) =>
      all.map((each) =>
        Object.fromEntries(
          Object.entries(each).filter(([, value]) => !/rgb/u.test(value)),
        ),
      );
    assert.deepEqual(
      withoutColors(await lookOfThePage(page)),
      withoutColors(ofTheSheet),
    );
  }
  const [usual, amongRules] = looks;
  assert.ok(usual && usual.length > 20);
  assert.deepEqual(amongRules, usual);
});
