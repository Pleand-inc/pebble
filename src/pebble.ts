import { listenToThePage } from "pebble/src/events-of-the-page";
import { framesOfAPage } from "pebble/src/frames";
import { Layer } from "pebble/src/layer";
import { pickedPart } from "pebble/src/part-of-a-page";
import { Sending } from "pebble/src/sending";

function partWithTheFocus() {
  const focused = document.activeElement;
  if (focused === null || focused === document.body) return undefined;
  return focused.matches(framesOfAPage) ? undefined : focused;
}

export class Pebble {
  readonly #layer = new Layer();
  readonly #sending = new Sending(this.#layer.tooltip);
  readonly #listening = new AbortController();
  readonly #whenOff: () => void;
  #pointed = partWithTheFocus();
  #picked: Element | undefined;
  #focusedBefore: Element | null = null;
  #nextDrawing = 0;

  constructor(whenOff: () => void) {
    this.#whenOff = whenOff;
    this.#layer.hint.whenPressed(() => this.#sending.openTheChat());
    listenToThePage(
      this.#layer,
      {
        point: (part) => this.#point(part),
        pick: () => this.#pick(),
        goBack: () => this.#goBack(),
        changeTheWords: () => this.#sending.changeTheWords(),
      },
      this.#listening.signal,
    );
    this.#draw();
  }

  turnOff() {
    this.#endThePick();
    this.#sending.turnOff();
    cancelAnimationFrame(this.#nextDrawing);
    this.#listening.abort();
    this.#layer.element.remove();
    this.#whenOff();
  }

  #point(part: Element | undefined) {
    if (part === this.#pointed) return;
    this.#pointed = part;
    if (this.#picked === undefined) this.#layer.standAboveThePage(part);
  }

  #pick() {
    if (this.#pointed === undefined) return false;
    if (this.#picked === undefined)
      this.#focusedBefore = document.activeElement;
    if (this.#picked !== this.#pointed) {
      this.#picked = this.#pointed;
      this.#sending.openAt(pickedPart(this.#picked, this.#layer.element));
    }
    this.#layer.standAboveThePage(this.#picked);
    this.#layer.tooltip.focus();
    return true;
  }

  #goBack() {
    if (this.#picked === undefined) this.turnOff();
    else this.#endThePick();
  }

  #endThePick() {
    if (this.#picked === undefined) return;
    const pointed = this.#pointed;
    this.#picked = undefined;
    if (
      this.#focusedBefore instanceof HTMLElement ||
      this.#focusedBefore instanceof SVGElement
    )
      this.#focusedBefore.focus({ preventScroll: true });
    this.#sending.close();
    this.#pointed = pointed;
  }

  readonly #draw = () => {
    const part = this.#picked ?? this.#pointed;
    if (!this.#layer.standsFor(part)) {
      this.#layer.standAboveThePage(part);
      if (this.#picked !== undefined) this.#layer.tooltip.focus();
    }
    this.#layer.draw(this.#pointed, this.#picked);
    this.#layer.hint.show(this.#picked === undefined ? this.#sending.hint : "");
    this.#nextDrawing = requestAnimationFrame(this.#draw);
  };
}
