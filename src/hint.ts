import { words } from "pebble/src/words";

export type ActOfTheHint = keyof typeof words.actsOfTheHint;

export interface Telling {
  sentence: string;
  text?: string | undefined;
  acts?: readonly ActOfTheHint[];
}

const actsInTheirOrder = [
  "reload",
  "signIn",
  "connect",
  "askAgain",
  "open",
  "allow",
  "decline",
] as const satisfies ActOfTheHint[];

function madeButton(act: ActOfTheHint) {
  const button = document.createElement("button");
  button.textContent = words.actsOfTheHint[act];
  button.className = act === "decline" ? "second" : "";
  button.hidden = true;
  return { act, button };
}

export class Hint {
  readonly element = document.createElement("div");
  readonly #sentence = document.createElement("p");
  readonly #form = document.createElement("form");
  readonly #buttons = actsInTheirOrder.map(madeButton);

  constructor() {
    this.#sentence.role = "status";
    this.#form.append(...this.#buttons.map(({ button }) => button));
    this.element.className = "hint";
    this.element.append(this.#sentence, this.#form);
  }

  whenPressed(press: (act: ActOfTheHint) => void) {
    this.#form.addEventListener("submit", (event) => {
      event.preventDefault();
      const pressed = this.#buttons.find(
        ({ button }) => button === event.submitter,
      );
      if (pressed !== undefined) press(pressed.act);
    });
  }

  show({ sentence, text = "", acts = [] }: Telling) {
    const said = [sentence, text].filter((each) => each !== "").join("\n");
    this.element.hidden = said === "";
    if (this.#sentence.textContent !== said) this.#sentence.textContent = said;
    this.#form.hidden = acts.length === 0;
    for (const { act, button } of this.#buttons)
      button.hidden = !acts.includes(act);
  }
}
