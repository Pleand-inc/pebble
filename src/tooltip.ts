import { Offered } from "pebble/src/offered";
import type { WhatIsOffered } from "pebble/src/offered";
import { words } from "pebble/src/words";

export type Act = keyof typeof words.acts;

export interface Face {
  sentence: string;
  act: Act;
  isWaiting: boolean;
  text?: string;
  at?: string;
  offered?: WhatIsOffered;
}

const nothing = { isPressed: false } as const satisfies WhatIsOffered;

function write(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

export class Tooltip {
  readonly element = document.createElement("div");
  readonly offered = new Offered(() => this.focus());
  readonly #field = document.createElement("textarea");
  readonly #sentence = document.createElement("p");
  readonly #button = document.createElement("button");
  readonly #bar = document.createElement("progress");
  readonly #text = document.createElement("div");
  readonly #form = document.createElement("form");

  constructor() {
    const label = document.createElement("label");
    const sending = document.createElement("div");

    label.id = "name";
    label.htmlFor = "words";
    label.textContent = words.field;
    this.#field.id = "words";
    this.#sentence.id = "sentence";
    this.#sentence.role = "status";
    this.#bar.setAttribute("aria-labelledby", this.#sentence.id);
    this.#text.className = "text";
    this.#text.role = "status";
    this.#text.tabIndex = 0;
    this.offered.tellByItself();
    sending.className = "sending";
    sending.append(this.#sentence, this.#button);
    this.#form.append(label, this.#field, sending, this.#text);

    this.element.className = "tooltip";
    this.element.role = "dialog";
    this.element.setAttribute("aria-labelledby", label.id);
    this.element.hidden = true;
    this.element.append(this.#bar, this.#form, this.offered.element);
  }

  get written() {
    return this.#field.value;
  }

  whenPressed(press: (written: string) => void) {
    this.#form.addEventListener("submit", (event) => {
      event.preventDefault();
      press(this.#field.value);
    });
  }

  open(written: string) {
    this.element.hidden = false;
    this.write(written);
  }

  close() {
    this.element.hidden = true;
    this.#field.value = "";
    this.offered.show("", nothing);
  }

  write(written: string) {
    if (this.#field.value !== written) this.#field.value = written;
  }

  show(face: Face) {
    const { sentence, act, text = "", at = "", offered = nothing } = face;
    write(this.#sentence, sentence);
    write(this.#button, words.acts[act]);
    write(this.#text, text);
    this.#text.hidden = text === "";
    this.#bar.hidden = !face.isWaiting;
    this.#field.readOnly = act === "stop";
    this.offered.show(at, offered);
  }

  focus() {
    this.#field.focus({ preventScroll: true });
  }

  hasTheFocusOnAButton() {
    return this.element.querySelector("button:focus") !== null;
  }
}
