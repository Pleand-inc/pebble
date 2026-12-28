import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { computeExecutablePath } from "@puppeteer/browsers";
import { browserOfTheTests } from "pebble/scripts/browser-of-the-tests";
import { buildTheExtension } from "pebble/scripts/build-the-extension";
import { loadPebble, repository } from "pebble/test/browser-with-pebble";
import puppeteer from "puppeteer-core";
import { z } from "zod";

const temporary = mkdtempSync(join(tmpdir(), "pebble-package-"));

after(() => {
  rmSync(temporary, { recursive: true, force: true, maxRetries: 5 });
});

function copyOfTheRepository(name: string) {
  const copy = join(temporary, name);
  mkdirSync(copy);
  for (const file of ["manifest.json", "package.json", "tsconfig.json"])
    cpSync(join(repository, file), join(copy, file));
  cpSync(join(repository, "src"), join(copy, "src"), { recursive: true });
  symlinkSync(join(repository, "node_modules"), join(copy, "node_modules"));
  return copy;
}

function filesIn(folder: string) {
  return Object.fromEntries(
    readdirSync(folder).map((name) => [
      name,
      readFileSync(join(folder, name), "utf8"),
    ]),
  );
}

async function assertThatABuildFailsAndChangesNothing(
  copy: string,
  message: RegExp,
) {
  const folder = join(copy, "dist");
  await buildTheExtension(repository, folder);
  writeFileSync(join(folder, "page.js"), "an earlier build");
  const earlier = filesIn(folder);
  await assert.rejects(buildTheExtension(copy, folder), message);
  assert.deepEqual(filesIn(folder), earlier);
}

test("package: The built folder in a browser", async () => {
  const folder = join(temporary, "extension");
  mkdirSync(folder);
  writeFileSync(join(folder, "left.js"), "");
  await buildTheExtension(repository, folder);
  assert.equal(existsSync(join(folder, "left.js")), false);

  const browser = await puppeteer.launch({
    executablePath: computeExecutablePath(browserOfTheTests),
    pipe: true,
    userDataDir: join(temporary, "profile"),
    enableExtensions: [folder],
  });
  try {
    const extensions = [...(await browser.extensions()).values()];
    assert.deepEqual(
      extensions.map(({ name, enabled }) => ({ name, enabled })),
      [{ name: "pebble", enabled: true }],
    );
  } finally {
    await browser.close();
  }
});

test("package: The id of the loaded extension", async () => {
  const folder = join(temporary, "id");
  await buildTheExtension(repository, folder);
  const { browser, extension } = await loadPebble(
    folder,
    join(temporary, "profile-of-the-id"),
  );
  await browser.close();
  assert.equal(extension.id, "ghokpeoahgbjhdfhkehgmcejhlfcobbi");
});

test("package: An import that is not there", async () => {
  const copy = copyOfTheRepository("import");
  const script = join(copy, "src", "background.ts");
  writeFileSync(script, 'import "pebble/src/no-such-module";\n');
  await assertThatABuildFailsAndChangesNothing(copy, /no-such-module/u);
});

test("package: A script with a fault of syntax", async () => {
  const copy = copyOfTheRepository("syntax");
  writeFileSync(join(copy, "src", "page.ts"), "const = ;\n");
  await assertThatABuildFailsAndChangesNothing(copy, /page\.ts/u);
});

test("package: The manifest of the built folder", async () => {
  const folder = join(temporary, "manifest");
  await buildTheExtension(repository, folder);
  const manifest = z
    .record(z.string(), z.unknown())
    .parse(JSON.parse(readFileSync(join(folder, "manifest.json"), "utf8")));
  assert.deepEqual(manifest.permissions, [
    "activeTab",
    "scripting",
    "sidePanel",
    "storage",
  ]);
  assert.deepEqual(manifest.optional_host_permissions, [
    "https://*/*",
    "http://localhost/*",
    "http://127.0.0.1/*",
  ]);
  assert.deepEqual(manifest.action, { default_title: "pebble" });
  assert.deepEqual(manifest.background, { service_worker: "background.js" });
  assert.deepEqual(manifest.options_ui, {
    page: "options.html",
    open_in_tab: true,
  });
  assert.deepEqual(Object.keys(manifest).toSorted(), [
    "action",
    "background",
    "description",
    "key",
    "manifest_version",
    "minimum_chrome_version",
    "name",
    "optional_host_permissions",
    "options_ui",
    "permissions",
    "version",
  ]);
});
