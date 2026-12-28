import { hasASize, insideOf, placeOfTheTooltip } from "pebble/src/boxes";
import type { Box } from "pebble/src/boxes";
import { framesOfAPage } from "pebble/src/frames";
import { Tooltip } from "pebble/src/tooltip";
import { words } from "pebble/src/words";

import look from "pebble/src/look.css";

function partOfTheLayer(className: string) {
  const element = document.createElement("div");
  element.className = className;
  return element;
}

function putAt(element: HTMLElement, box: Box | undefined) {
  element.hidden = box === undefined;
  if (box === undefined) return;
  element.style.left = `${box.x}px`;
  element.style.top = `${box.y}px`;
  element.style.width = `${box.width}px`;
  element.style.height = `${box.height}px`;
}

function homeFor(part: Element | undefined) {
  return (
    part?.closest(":popover-open, dialog:modal") ??
    [...document.querySelectorAll("dialog:modal")].at(-1) ??
    document.documentElement
  );
}

export class Layer {
  readonly element = document.createElement("div");
  readonly tooltip = new Tooltip();
  readonly #root = this.element.attachShadow({ mode: "closed" });
  readonly #covers = partOfTheLayer("covers");
  readonly #pointed = partOfTheLayer("outline pointed");
  readonly #picked = partOfTheLayer("outline picked");
  readonly #hint = partOfTheLayer("hint");

  constructor() {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(look);
    this.#root.adoptedStyleSheets = [sheet];
    this.#hint.role = "status";
    this.#root.append(
      this.#covers,
      this.#pointed,
      this.#picked,
      this.#hint,
      this.tooltip.element,
    );
    this.element.popover = "manual";
  }

  standsFor(part: Element | undefined) {
    return (
      this.element.parentNode === homeFor(part) &&
      this.element.matches(":popover-open") &&
      this.element.checkVisibility()
    );
  }

  standAboveThePage(part: Element | undefined) {
    const home = homeFor(part);
    if (this.element.parentNode !== home) home.append(this.element);
    else if (this.element.matches(":popover-open")) this.element.hidePopover();
    this.element.showPopover();
  }

  partOfThePageAt({ clientX, clientY }: MouseEvent) {
    const own = this.#root.elementFromPoint(clientX, clientY);
    if (this.tooltip.element.contains(own)) return undefined;
    return document
      .elementsFromPoint(clientX, clientY)
      .find((element) => element !== this.element);
  }

  draw(pointed: Element | undefined, picked: Element | undefined) {
    const window = this.element.getBoundingClientRect();
    const boxOfTheOutline = (part: Element | undefined) =>
      part && insideOf(window, part.getBoundingClientRect());
    putAt(this.#pointed, boxOfTheOutline(pointed));
    putAt(this.#picked, boxOfTheOutline(picked));
    this.#drawTheHint(picked === undefined);
    this.#coverTheFrames();
    if (picked !== undefined) this.#putTheTooltipAt(picked);
  }

  #drawTheHint(isShown: boolean) {
    this.#hint.hidden = !isShown;
    const text = isShown ? words.hint : "";
    if (this.#hint.textContent !== text) this.#hint.textContent = text;
  }

  #coverTheFrames() {
    const frames = document.querySelectorAll(framesOfAPage);
    while (this.#covers.childElementCount > frames.length)
      this.#covers.lastElementChild?.remove();
    while (this.#covers.childElementCount < frames.length)
      this.#covers.append(document.createElement("div"));
    for (const [index, cover] of [...this.#covers.children].entries()) {
      const box = frames[index]?.getBoundingClientRect();
      if (cover instanceof HTMLElement) putAt(cover, box);
    }
  }

  #putTheTooltipAt(picked: Element) {
    const box = picked.getBoundingClientRect();
    if (!hasASize(box)) return;
    const { element } = this.tooltip;
    const place = placeOfTheTooltip(
      this.element.getBoundingClientRect(),
      box,
      element.getBoundingClientRect(),
    );
    element.style.left = `${place.x}px`;
    element.style.top = `${place.y}px`;
  }
}
