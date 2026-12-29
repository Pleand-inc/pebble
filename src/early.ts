import { isMarked, takeTheMarkOff } from "pebble/src/mark-of-the-tab";
import { Pebble } from "pebble/src/pebble";
import { sheetOf } from "pebble/src/sheets";
import { howItBegins } from "pebble/src/telling-the-worker";

const longestTimeWithoutThePage = 800;

const hiding = sheetOf(
  "html { opacity: 0 !important; transition: none !important }",
);

function hideThePage() {
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, hiding];
}

function showThePage() {
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
    (sheet) => sheet !== hiding,
  );
}

async function begin() {
  const { isOn, kept } = (await howItBegins()) ?? { isOn: false };
  const { pebble } = globalThis;
  if (!isOn) {
    takeTheMarkOff();
    pebble?.turnOff();
  } else if (pebble === undefined) Pebble.stayOnWith(kept);
  else pebble.lookAgain();
}

if (isMarked()) {
  hideThePage();
  setTimeout(showThePage, longestTimeWithoutThePage);
}

begin()
  .catch(() => undefined)
  .finally(showThePage);

addEventListener("pageshow", ({ persisted }) => {
  if (persisted) begin().catch(() => undefined);
});
