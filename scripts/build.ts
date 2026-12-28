import { join } from "node:path";

import { buildTheExtension } from "pebble/scripts/build-the-extension";

const repository = join(import.meta.dirname, "..");
const folder = join(repository, "dist");

await buildTheExtension(repository, folder);
console.log(folder);
