import { setTimeout as pause } from "node:timers/promises";

import { startABrowserWithPebble } from "pebble/test/browser-with-pebble";
import { holdsPebble, pageOf } from "pebble/test/pebble-in-a-page";

declare global {
  var seen: string[];
}

const immediately = process.argv[2] === "immediately";
const presses = 400;
const running = await startABrowserWithPebble();
const [worker] = await running.extension.workers();
if (worker === undefined) throw new Error("no service worker");
await worker.evaluate((injectImmediately) => {
  globalThis.seen = [];
  const run = chrome.scripting.executeScript.bind(chrome.scripting);
  Reflect.set(
    chrome.scripting,
    "executeScript",
    async (what: { target: { tabId: 0 }; files: string[] }) => {
      seen.push(`asked ${Date.now()}`);
      try {
        const result = await run({ ...what, injectImmediately });
        seen.push(`ran ${Date.now()} ${JSON.stringify(result)}`);
      } catch (error) {
        seen.push(`refused ${Date.now()} ${String(error)}`);
        for (const wait of [0, 20, 100, 500]) {
          await new Promise((resolve) => {
            setTimeout(resolve, wait);
          });
          const tab = await chrome.tabs.get(what.target.tabId);
          const again = await run({ ...what, injectImmediately }).then(
            () => "ran",
            String,
          );
          seen.push(`again ${Date.now()} ${tab.url} ${tab.status} ${again}`);
          if (again === "ran") return;
        }
        throw error;
      }
    },
  );
  chrome.action.onClicked.addListener(({ id, url, status }) => {
    seen.push(`click ${Date.now()} ${id} ${url} ${status}`);
  });
}, immediately);

let failed = 0;
for (let count = 0; count < presses; count += 1) {
  const page = await running.open(pageOf('<p id="part">part</p>'));
  await page.bringToFront();
  const pressed = Date.now();
  await running.extension.triggerAction(page);
  let shown = false;
  for (let tries = 0; tries < 60 && !shown; tries += 1) {
    shown = await holdsPebble(page);
    if (!shown) await pause(50);
  }
  const again = await worker.evaluate(() =>
    seen.splice(0).filter((each) => /^(again|refused)/u.test(each)),
  );
  if (again.length > 0) console.log(count, shown, again);
  if (!shown) {
    failed += 1;
    await pause(3000);
    console.log(
      immediately,
      count,
      page.url(),
      pressed,
      await worker.evaluate(() => seen.slice(-4)),
      "later",
      await holdsPebble(page),
    );
    await running.extension.triggerAction(page);
    await pause(1000);
    console.log("after a second press", await holdsPebble(page));
  }
  if (count % 3 === 0) await page.close();
}
console.log({ immediately, presses, failed });
await running.close();
