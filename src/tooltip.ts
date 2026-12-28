import { words } from "pebble/src/words";

export class Tooltip {
  readonly element = document.createElement("div");
  readonly #field = document.createElement("textarea");
  readonly #sentence = document.createElement("p");

  constructor() {
    const form = document.createElement("form");
    const label = document.createElement("label");
    const sending = document.createElement("div");
    const button = document.createElement("button");

    label.id = "name";
    label.htmlFor = "words";
    label.textContent = words.field;
    this.#field.id = "words";
    this.#sentence.role = "status";
    button.textContent = words.send;
    sending.className = "sending";
    sending.append(this.#sentence, button);
    form.append(label, this.#field, sending);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.#send();
    });

    this.element.className = "tooltip";
    this.element.role = "dialog";
    this.element.setAttribute("aria-labelledby", label.id);
    this.element.hidden = true;
    this.element.append(form);
  }

  open() {
    this.element.hidden = false;
    this.takeTheSentenceBack();
    this.focus();
  }

  close() {
    this.element.hidden = true;
    this.#field.value = "";
  }

  focus() {
    this.#field.focus({ preventScroll: true });
  }

  takeTheSentenceBack() {
    this.#sentence.textContent = "";
  }

  #send() {
    if (this.#field.value.trim() === "") {
      this.#sentence.textContent = words.withoutWords;
      this.focus();
      return;
    }
    this.#sentence.textContent = words.withoutAServer;
  }
}
