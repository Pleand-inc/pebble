import { homedir } from "node:os";
import { join } from "node:path";

import { Browser } from "@puppeteer/browsers";

export const browserOfTheTests = {
  browser: Browser.CHROME,
  buildId: "152.0.7977.75",
  cacheDir: join(homedir(), ".cache", "puppeteer"),
};
