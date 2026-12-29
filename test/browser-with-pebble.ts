import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { OutgoingHttpHeaders, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { computeExecutablePath } from "@puppeteer/browsers";
import { browserOfTheTests } from "pebble/scripts/browser-of-the-tests";
import { buildTheExtension } from "pebble/scripts/build-the-extension";
import puppeteer, { TargetType } from "puppeteer-core";
import type { Browser, Extension } from "puppeteer-core";
import { z } from "zod";

export const repository = join(import.meta.dirname, "..");

export const windowOfTheTests = { width: 1000, height: 800 } as const;

export type PageOfTheShop = (response: ServerResponse) => void;

export function whole(html: string, headers: OutgoingHttpHeaders = {}) {
  return ((response) => {
    response
      .writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        ...headers,
      })
      .end(html);
  }) satisfies PageOfTheShop;
}

async function listenWith(pages: ReadonlyMap<string, PageOfTheShop>) {
  const server = createServer(({ url = "/" }, response) => {
    const [path = "/"] = url.split("?");
    const page = pages.get(path);
    if (page === undefined) response.writeHead(404).end();
    else page(response);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string")
    throw new Error("the server of the tests has no port");
  return {
    port: address.port,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

async function untilTheActionIsHeard(browser: Browser, { id }: Extension) {
  const target = await browser.waitForTarget(
    (each) =>
      each.type() === TargetType.SERVICE_WORKER && each.url().includes(id),
  );
  const worker = await target.worker();
  await worker?.evaluate(async () => {
    while (!chrome.action.onClicked.hasListeners())
      await new Promise((resolve) => {
        setTimeout(resolve, 10);
      });
  });
}

export async function loadPebble(folder: string, profile: string) {
  const browser = await puppeteer.launch({
    executablePath: computeExecutablePath(browserOfTheTests),
    pipe: true,
    userDataDir: profile,
    enableExtensions: [folder],
    defaultViewport: windowOfTheTests,
    args: ["--no-first-run", "--no-default-browser-check"],
  });
  const extension = [...(await browser.extensions()).values()].find(
    ({ name }) => name === "pebble",
  );
  if (extension === undefined) {
    await browser.close();
    throw new Error("Chrome did not load pebble");
  }
  return { browser, extension };
}

const hostsOfTheServers = ["https://*/*", "http://127.0.0.1/*"];

export async function inTheSettingsOfChrome(browser: Browser, calls: string[]) {
  const page = await browser.newPage();
  await page.goto("chrome://extensions");
  for (const call of calls) await page.evaluate(call);
  await page.close();
}

function holdInTheManifest(folder: string, hosts: string[]) {
  const file = join(folder, "manifest.json");
  const manifest = z
    .looseObject({})
    .parse(JSON.parse(readFileSync(file, "utf8")));
  writeFileSync(file, JSON.stringify({ ...manifest, host_permissions: hosts }));
}

export function letChromeGrantWithoutAQuestion(
  browser: Browser,
  { id }: Extension,
) {
  return inTheSettingsOfChrome(
    browser,
    hostsOfTheServers.map(
      (host) =>
        `chrome.developerPrivate.addHostPermission("${id}", "${host}")` as const,
    ),
  );
}

export async function startABrowserWithPebble(hostsOfTheManifest?: string[]) {
  await using starting = new AsyncDisposableStack();
  const temporary = mkdtempSync(join(tmpdir(), "pebble-"));
  starting.defer(() => {
    rmSync(temporary, { recursive: true, force: true, maxRetries: 5 });
  });
  const folder = join(temporary, "extension");
  await buildTheExtension(repository, folder);
  if (hostsOfTheManifest !== undefined)
    holdInTheManifest(folder, hostsOfTheManifest);

  const pages = new Map<string, PageOfTheShop>();
  const [first, second] = [await listenWith(pages), await listenWith(pages)];
  starting.defer(() => {
    first.close();
    second.close();
  });

  const { browser, extension } = await loadPebble(
    folder,
    join(temporary, "profile"),
  );
  starting.defer(() => browser.close());
  await untilTheActionIsHeard(browser, extension);
  if (hostsOfTheManifest === undefined)
    await letChromeGrantWithoutAQuestion(browser, extension);

  const serve = (html: string, headers?: OutgoingHttpHeaders) => {
    const path = `/${pages.size}` as const;
    pages.set(path, whole(html, headers));
    return path;
  };

  const started = starting.move();
  const shop = `http://localhost:${first.port}` as const;
  return {
    browser,
    extension,
    shop,
    anotherShop: `http://localhost:${second.port}` as const,
    putAt(path: string, page: PageOfTheShop) {
      pages.set(path, page);
      return `${shop}${path}` as const;
    },
    addressOf: (html: string, headers?: OutgoingHttpHeaders) =>
      `${shop}${serve(html, headers)}` as const,
    addressAtAnotherSiteOf: (html: string, headers?: OutgoingHttpHeaders) =>
      `http://elsewhere.localhost:${first.port}${serve(html, headers)}` as const,
    async open(html: string, headers?: OutgoingHttpHeaders) {
      const page = await browser.newPage();
      await page.goto(this.addressOf(html, headers));
      return page;
    },
    async closeThePagesOfTheShops() {
      for (const page of await browser.pages())
        if (page.url().startsWith("http://")) await page.close();
    },
    close: () => started.disposeAsync(),
  };
}

export type BrowserWithPebble = Awaited<
  ReturnType<typeof startABrowserWithPebble>
>;
