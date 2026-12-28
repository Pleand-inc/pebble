import { refused } from "pebble/src/protocol";
import type { Offer } from "pebble/src/protocol";
import { Resting } from "pebble/src/resting";
import { words } from "pebble/src/words";

export interface WhatIsOffered {
  see?: string | undefined;
  offer?: Offer | typeof refused | undefined;
  isPressed: boolean;
}

export interface WhenPressed {
  see: (address: string) => void;
  accept: (offer: Offer) => void;
}

interface Ready {
  at: string;
  offer: Offer;
  button: HTMLButtonElement;
  resting: Resting;
}

const keysThatPress = new Set(["Enter", " "]);

function write(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
  element.hidden = text === "";
}

type Holder = "div" | "form" | "h2" | "p";

function made(name: Holder, className: string) {
  const element = document.createElement(name);
  element.className = className;
  return element;
}

export class Offered {
  readonly element = made("div", "offered");
  readonly #place = made("form", "place");
  readonly #host = made("p", "host");
  readonly #seeing = document.createElement("button");
  readonly #refusedAddress = made("p", "refused-address");
  readonly #refusedOffer = made("p", "refused-offer");
  readonly #box = made("div", "offer");
  readonly #told = made("div", "told");
  readonly #text = made("p", "what-it-does");
  readonly #press = made("form", "press");
  readonly #pressed = made("p", "pressed");
  readonly #refusedPress = made("p", "refused-press");
  readonly #takeTheFocus: () => void;
  #address: string | undefined;
  #ready: Ready | undefined;
  #countsAsAPress: boolean | undefined;

  constructor(takeTheFocus: () => void) {
    const heading = made("h2", "whose");
    this.#takeTheFocus = takeTheFocus;
    heading.textContent = words.offered.heading;
    this.#seeing.className = "second";
    this.#seeing.textContent = words.offered.see;
    this.#refusedPress.role = "status";
    this.#place.append(this.#host, this.#seeing);
    this.#told.append(heading, this.#text);
    this.#box.append(
      this.#told,
      this.#press,
      this.#pressed,
      this.#refusedPress,
    );
    this.element.append(
      this.#place,
      this.#refusedAddress,
      this.#refusedOffer,
      this.#box,
    );
    this.show("", { isPressed: false });
  }

  tellByItself() {
    for (const each of [this.#told, this.#refusedAddress, this.#refusedOffer])
      each.role = "status";
  }

  whenPressed({ see, accept }: WhenPressed) {
    this.#place.addEventListener("submit", (event) => {
      event.preventDefault();
      if (this.#address !== undefined) see(this.#address);
    });
    this.#press.addEventListener("submit", (event) => {
      event.preventDefault();
      if (this.#ready === undefined) return;
      const { offer, resting } = this.#ready;
      const counts = this.#countsAsAPress ?? resting.hasRested;
      write(this.#refusedPress, counts ? "" : words.offered.refusedPress);
      if (counts) accept(offer);
    });
  }

  show(at: string, { see, offer, isPressed }: WhatIsOffered) {
    this.#lead(see === refused ? undefined : see);
    write(
      this.#refusedAddress,
      see === refused ? words.offered.refusedAddress : "",
    );
    write(
      this.#refusedOffer,
      offer === refused ? words.offered.refusedOffer : "",
    );
    this.#offer(at, offer === refused ? undefined : offer, isPressed);
    this.element.hidden = see === undefined && offer === undefined;
  }

  notice(event: MouseEvent | KeyboardEvent) {
    if (!event.isTrusted) return;
    const isOfAKey = event instanceof KeyboardEvent;
    if (isOfAKey && !keysThatPress.has(event.key)) return;
    if (event.type === "mouseup" || event.type === "keyup")
      setTimeout(() => {
        this.#countsAsAPress = undefined;
      }, 0);
    else if (isOfAKey && event.repeat)
      this.#countsAsAPress = this.#countsAsAPress === true;
    else this.#countsAsAPress = this.#isReadyFor(isOfAKey);
  }

  #isReadyFor(isAKey: boolean) {
    if (this.#ready === undefined) return false;
    const { button, resting } = this.#ready;
    return resting.hasRested && (!isAKey || button.matches(":focus"));
  }

  #lead(address: string | undefined) {
    this.#address = address;
    if (address === undefined && this.#seeing.matches(":focus"))
      this.#takeTheFocus();
    write(this.#host, address === undefined ? "" : new URL(address).host);
    this.#place.hidden = address === undefined;
  }

  #offer(at: string, offer: Offer | undefined, isPressed: boolean) {
    const stillThere = isPressed ? undefined : offer;
    this.#box.hidden = offer === undefined;
    write(this.#text, offer?.text ?? "");
    write(this.#pressed, isPressed ? words.offered.pressed : "");
    if (this.#ready?.at === (stillThere && at)) return;
    write(this.#refusedPress, "");
    if (this.#ready?.button.matches(":focus") === true) this.#takeTheFocus();
    this.#press.hidden = stillThere === undefined;
    this.#ready = stillThere && this.#makeReady(at, stillThere);
    this.#press.replaceChildren(...(this.#ready ? [this.#ready.button] : []));
  }

  #makeReady(at: string, offer: Offer) {
    const button = document.createElement("button");
    this.#told.id = `offer-of-${at}`;
    button.textContent = offer.label;
    button.ariaLabel = `${words.offered.heading}: ${offer.label}`;
    button.setAttribute("aria-describedby", this.#told.id);
    return {
      at,
      offer,
      button,
      resting: new Resting(this.#box, button),
    } satisfies Ready;
  }
}
