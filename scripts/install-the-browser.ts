import { install } from "@puppeteer/browsers";
import { browserOfTheTests } from "pebble/scripts/browser-of-the-tests";

const { executablePath } = await install(browserOfTheTests);
console.log(executablePath);
