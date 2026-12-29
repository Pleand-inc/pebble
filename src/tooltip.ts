import type { Turn } from "pebble/src/draft";
import { Offered } from "pebble/src/offered";
import type { WhatIsOffered } from "pebble/src/offered";
import { words } from "pebble/src/words";

export type Act = keyof typeof words.acts;

export interface Face {
  sentence: string;
  act: Act;
  isWaiting: boolean;
  text?: string | undefined;
  at?: string | undefined;
  offered?: WhatIsOffered | undefined;
}

export type TurnToShow = Pick<Turn, "words" | "text" | "by">;

export interface TalkToShow {
  turns: TurnToShow[];
  canBeSettled: boolean;
}

const nothing = { isPressed: false } as const satisfies WhatIsOffered;

function write(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

function madeTurn({ words: written, text, by }: TurnToShow) {
  const turn = document.createElement("div");
  const asked = document.createElement("div");
  asked.className = "asked";
  asked.textContent = written;
  turn.append(asked);
  if (by !== undefined) {
    const person = document.createElement("div");
    person.className = "person";
    person.textContent = by;
    turn.prepend(person);
  }
  if (text !== undefined) {
    const answered = document.createElement("div");
    answered.className = "answered";
    answered.textContent = text;
    turn.append(answered);
  }
  return turn;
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
  readonly #turns = document.createElement("div");
  readonly #settling = document.createElement("form");
  #shownTurns = "";

  constructor() {
    const label = document.createElement("label");
    const sending = document.createElement("div");
    const settling = document.createElement("button");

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

    this.#turns.className = "turns";
    this.#turns.role = "region";
    this.#turns.ariaLabel = words.talk.title;
    this.#turns.tabIndex = 0;
    settling.className = "second";
    settling.textContent = words.talk.settle;
    this.#settling.className = "settling";
    this.#settling.append(settling);
    this.showTheTalk({ turns: [], canBeSettled: false });

    this.element.className = "tooltip";
    this.element.role = "dialog";
    this.element.setAttribute("aria-labelledby", label.id);
    this.element.hidden = true;
    this.element.append(
      this.#bar,
      this.#turns,
      this.#form,
      this.offered.element,
      this.#settling,
    );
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

  whenSettled(settle: () => void) {
    this.#settling.addEventListener("submit", (event) => {
      event.preventDefault();
      settle();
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
    this.showTheTalk({ turns: [], canBeSettled: false });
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

  showTheTalk({ turns, canBeSettled }: TalkToShow) {
    const shown = JSON.stringify(turns);
    this.#turns.hidden = turns.length === 0;
    if (!canBeSettled && this.#settling.contains(this.#focused())) this.focus();
    this.#settling.hidden = !canBeSettled;
    if (shown === this.#shownTurns) return;
    this.#shownTurns = shown;
    this.#turns.replaceChildren(...turns.map(madeTurn));
    this.#turns.scrollTop = this.#turns.scrollHeight;
  }

  focus() {
    this.#field.focus({ preventScroll: true });
  }

  #focused() {
    return this.element.querySelector(":focus");
  }
}
