import { words } from "pebble/src/words";

export class Hint {
  readonly element = document.createElement("div");
  readonly #sentence = document.createElement("p");
  readonly #form = document.createElement("form");

  constructor() {
    const button = document.createElement("button");
    button.textContent = words.chat.open;
    this.#sentence.role = "status";
    this.#form.append(button);
    this.element.className = "hint";
    this.element.append(this.#sentence, this.#form);
  }

  whenPressed(press: () => void) {
    this.#form.addEventListener("submit", (event) => {
      event.preventDefault();
      press();
    });
  }

  show(sentence: string) {
    this.element.hidden = sentence === "";
    if (this.#sentence.textContent !== sentence)
      this.#sentence.textContent = sentence;
  }
}
