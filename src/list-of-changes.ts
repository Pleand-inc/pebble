import { plain } from "code-checks/values/kind";
import { changesThatWait } from "pebble/src/draft";
import type { Change, Draft, Work } from "pebble/src/draft";
import { endsTheRequest } from "pebble/src/ends-of-a-request";
import { actOf, sentenceOf, textOf } from "pebble/src/how-it-stands";
import type { Shown } from "pebble/src/how-it-stands";
import { howMany } from "pebble/src/numbers";
import type { HowMany } from "pebble/src/numbers";
import { Offered } from "pebble/src/offered";
import { refused } from "pebble/src/protocol";
import type { Offer } from "pebble/src/protocol";
import { words } from "pebble/src/words";

type OfferOfADraft = Draft["offer"];

type ActInTheList = "signIn" | "connect" | "reload";

export interface WhatTheListShows {
  draft: Draft;
  leftOut: HowMany;
  pressOf: (offer: Offer) => Shown | undefined;
}

export interface PressesInTheList {
  accept: (offer: Offer) => void;
  act: (act: ActInTheList, shown: Shown) => void;
  close: () => void;
}

const actsInTheList = new Set<string>([
  "signIn",
  "connect",
  "reload",
] satisfies ActInTheList[]);

function isAnActInTheList(act: string): act is ActInTheList {
  return actsInTheList.has(act);
}

function write(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
  element.hidden = text === "";
}

function made(name: keyof HTMLElementTagNameMap, className: string) {
  const element = document.createElement(name);
  element.className = className;
  return element;
}

function withText(
  name: keyof HTMLElementTagNameMap,
  className: string,
  text: string,
) {
  const element = made(name, className);
  element.textContent = text;
  return element;
}

function madeChange({ words: written, name, by }: Change) {
  const entry = made("li", "change");
  const about = [name, by].filter((each) => each !== undefined).join(" · ");
  entry.append(withText("div", "asked", written));
  if (about !== "") entry.append(withText("div", "about", about));
  return entry;
}

function madeStep({ text, state }: Work["steps"][number]) {
  const entry = made("li", "step");
  entry.append(
    withText("span", "what", text),
    withText("span", state, words.list.steps[state]),
  );
  return entry;
}

function howItWasPressed(offer: OfferOfADraft, shown: Shown | undefined) {
  return {
    offer,
    isPressed:
      shown !== undefined && (shown.isWaiting || endsTheRequest(shown.outcome)),
  };
}

function showAnOffer(
  buttons: Offered,
  offer: OfferOfADraft,
  shown: Shown | undefined,
) {
  const at =
    offer === undefined || offer === refused
      ? ""
      : encodeURIComponent(offer.id);
  buttons.show(at, howItWasPressed(offer, shown));
}

export class ListOfChanges {
  readonly element = made("div", "list");
  readonly offered = [
    new Offered(() => this.focus()),
    new Offered(() => this.focus()),
  ] as const;
  readonly #title = made("h2", "title");
  readonly #closing = document.createElement("form");
  readonly #button = document.createElement("button");
  readonly #changes = made("ol", "changes");
  readonly #leftOut = made("p", "left-out");
  readonly #whyNoOffer = made("p", "why-no-offer");
  readonly #work = made("div", "work");
  readonly #steps = made("ol", "steps");
  readonly #textOfTheWork = made("p", "text-of-the-work");
  readonly #pressed = made("p", "how-the-press-stands");
  readonly #acting = document.createElement("form");
  readonly #act = document.createElement("button");
  #shownChanges = "";
  #shownSteps = "";
  #shownPress: Shown | undefined;

  constructor() {
    const heading = made("div", "heading");
    const [ofTheDraft, ofTheWork] = this.offered;
    this.element.role = "dialog";
    this.element.ariaLabel = words.bar.tools.list;
    this.element.hidden = true;
    this.#button.className = "second";
    this.#button.textContent = words.list.close;
    this.#closing.append(this.#button);
    heading.append(this.#title, this.#closing);
    this.#changes.tabIndex = 0;
    this.#changes.ariaLabel = words.list.changes;
    this.#pressed.role = "status";
    this.#textOfTheWork.role = "status";
    this.#acting.append(this.#act);
    this.#work.append(this.#steps, this.#textOfTheWork, ofTheWork.element);
    this.element.append(
      heading,
      this.#changes,
      this.#leftOut,
      this.#work,
      this.#whyNoOffer,
      this.#pressed,
      this.#acting,
      ofTheDraft.element,
    );
  }

  get isOpen() {
    return !this.element.hidden;
  }

  whenPressed({ accept, act, close }: PressesInTheList) {
    this.#closing.addEventListener("submit", (event) => {
      event.preventDefault();
      close();
    });
    this.#acting.addEventListener("submit", (event) => {
      event.preventDefault();
      const shown = this.#shownPress;
      const wanted = shown && actOf(shown);
      if (
        shown !== undefined &&
        wanted !== undefined &&
        isAnActInTheList(wanted)
      )
        act(wanted, shown);
    });
    for (const each of this.offered)
      each.whenPressed({ see: () => undefined, accept });
  }

  open() {
    this.element.hidden = false;
    this.focus();
  }

  close() {
    this.element.hidden = true;
  }

  focus() {
    this.#button.focus({ preventScroll: true });
  }

  show({ draft, leftOut, pressOf }: WhatTheListShows) {
    const { merge, whyNoOffer = "" } = draft;
    this.#showTheChanges(changesThatWait(draft));
    write(
      this.#leftOut,
      leftOut === howMany.of(0) ? "" : sentenceOfWhatWasLeftOut(leftOut),
    );
    this.#showTheWork(merge);
    write(
      this.#whyNoOffer,
      draft.offer === undefined && merge?.state !== "working" ? whyNoOffer : "",
    );
    const [ofTheDraft, ofTheWork] = [draft.offer, merge?.offer].map(
      (offer) => ({
        offer,
        shown:
          offer === undefined || offer === refused ? undefined : pressOf(offer),
      }),
    );
    const [buttonsOfTheDraft, buttonsOfTheWork] = this.offered;
    showAnOffer(buttonsOfTheDraft, ofTheDraft?.offer, ofTheDraft?.shown);
    showAnOffer(buttonsOfTheWork, ofTheWork?.offer, ofTheWork?.shown);
    this.#showThePress(ofTheDraft?.shown ?? ofTheWork?.shown);
  }

  #showTheChanges(waiting: readonly Change[]) {
    write(
      this.#title,
      waiting.length === 0
        ? words.list.nothingWaits
        : `${words.list.waiting} ${waiting.length}개`,
    );
    this.#changes.hidden = waiting.length === 0;
    const shown = JSON.stringify(
      waiting.map(({ id, words: written, name, by }) => [
        id,
        written,
        name,
        by,
      ]),
    );
    if (shown === this.#shownChanges) return;
    this.#shownChanges = shown;
    this.#changes.replaceChildren(...waiting.toReversed().map(madeChange));
  }

  #showTheWork(work: Work | undefined) {
    this.#work.hidden = work === undefined;
    const steps = work?.steps ?? [];
    const shown = JSON.stringify(steps);
    write(this.#textOfTheWork, work?.text ?? "");
    if (shown === this.#shownSteps) return;
    this.#shownSteps = shown;
    this.#steps.replaceChildren(...steps.map(madeStep));
  }

  #showThePress(shown: Shown | undefined) {
    this.#shownPress = shown;
    const act = shown && actOf(shown);
    const isToAct = act !== undefined && isAnActInTheList(act);
    const said =
      shown === undefined || shown.outcome.kind === "changed"
        ? []
        : [
            sentenceOf(shown, {
              address: location.href,
              hasLeftForAnotherTab: false,
            }),
            textOf(shown) ?? "",
          ];
    write(this.#pressed, said.filter((each) => each !== "").join("\n"));
    this.#acting.hidden = !isToAct || shown?.outcome.kind === "changed";
    if (isToAct) this.#act.textContent = words.acts[act];
  }
}

export function sentenceOfWhatWasLeftOut(leftOut: HowMany) {
  return `${words.leftOut} ${plain(leftOut)}곳이에요` as const;
}
