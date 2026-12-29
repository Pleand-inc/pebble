import type { Draft } from "pebble/src/draft";
import { looksOnThePage, sheetOfTheLooks } from "pebble/src/looks";
import type { LooksOfAChange } from "pebble/src/looks";
import { howMany } from "pebble/src/numbers";
import { copyOfThePage, thePageItself } from "pebble/src/original-page";
import type { OriginalPage } from "pebble/src/original-page";
import { Places } from "pebble/src/places";
import {
  holdsHere,
  isASelector,
  readTheStates,
} from "pebble/src/readable-states";
import type { ReadChange } from "pebble/src/readable-states";
import {
  goalsOf,
  isAChangeOfAPlace,
  wantedOf,
} from "pebble/src/wanted-of-a-draft";
import { Written } from "pebble/src/written";

const mostRoundsOfAFrame = 20;
const pauseOfAPageThatFights = 250;

const whatIsWatched = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["src", "srcset"],
} as const satisfies MutationObserverInit;

function looksIn(changes: readonly ReadChange[]) {
  return changes.map(({ states }) =>
    states.filter((each) => each.target === "look"),
  ) satisfies LooksOfAChange[];
}

export class Drawing {
  readonly #ofPebble: Element;
  readonly #places = new Places();
  readonly #written = new Written();
  readonly #observer = new MutationObserver(() => this.#followThePage());
  #changes: ReadChange[] = [];
  #isDrawn = true;
  #original: OriginalPage = thePageItself;
  #sheet: CSSStyleSheet | undefined;
  #looks = "";
  #rounds = howMany.of(0);
  #pause: ReturnType<typeof setTimeout> | undefined;
  leftOut = howMany.of(0);

  constructor(ofPebble: Element) {
    this.#ofPebble = ofPebble;
    this.#observer.observe(document, whatIsWatched);
  }

  get original() {
    return this.#original;
  }

  get isDrawn() {
    return this.#isDrawn;
  }

  originalText(node: Text) {
    return this.#written.originalText(node);
  }

  originalAddress(image: Element) {
    return this.#written.originalAt(image, "src") ?? "";
  }

  find(selector: string) {
    return isASelector(selector) ? this.#original.find(selector) : [];
  }

  standsInFor(element: Element) {
    return this.#places.standsInFor(element);
  }

  draw(draft: Draft | undefined) {
    const { changes, leftOut } =
      draft === undefined
        ? { changes: [], leftOut: howMany.of(0) }
        : readTheStates(draft);
    this.#changes = changes;
    this.leftOut = leftOut;
    this.#drawNow();
  }

  show(isDrawn: boolean) {
    this.#isDrawn = isDrawn;
    this.#drawNow();
  }

  keepInTheFrame() {
    if (this.#pause === undefined) this.#rounds = howMany.of(0);
    this.#wearTheSheet();
  }

  end() {
    clearTimeout(this.#pause);
    this.#changes = [];
    this.#drawNow();
    this.#observer.disconnect();
  }

  #followThePage() {
    if (this.#pause !== undefined) return;
    this.#rounds = howMany.sum([this.#rounds, howMany.of(1)]);
    if (this.#rounds <= howMany.of(mostRoundsOfAFrame)) {
      this.#drawNow();
      return;
    }
    this.#pause = setTimeout(() => {
      this.#pause = undefined;
      this.#rounds = howMany.of(0);
      this.#drawNow();
    }, pauseOfAPageThatFights);
  }

  #changesOfThisPage() {
    if (!this.#isDrawn) return [];
    return this.#changes.map(({ change, states }) => ({
      change,
      states: states.filter((each) => holdsHere(each, change)),
    })) satisfies ReadChange[];
  }

  #drawNow() {
    const changes = this.#changesOfThisPage();
    const states = changes.flatMap((each) => each.states);
    this.#written.giveUpWhatThePageWrote();
    this.#places.giveUpWhatThePageTook();
    this.#original = states.some(
      (each) => isAChangeOfAPlace(each) || each.target === "image",
    )
      ? copyOfThePage({
          places: this.#places,
          written: this.#written,
          ofPebble: this.#ofPebble,
        })
      : thePageItself;
    this.#written.draw(
      wantedOf(states, { original: this.#original, written: this.#written }),
    );
    this.#places.put(goalsOf(states, this.#original));
    this.#drawTheLooks(looksIn(changes));
    this.#observer.takeRecords();
  }

  #drawTheLooks(changes: readonly LooksOfAChange[]) {
    const looks = changes
      .map((each) => looksOnThePage(each, this.#original))
      .filter((each) => each.length > 0);
    const written = JSON.stringify(looks);
    if (written !== this.#looks) {
      this.#looks = written;
      this.#takeTheSheetOff();
      if (looks.length > 0) this.#sheet = sheetOfTheLooks(looks);
    }
    this.#wearTheSheet();
  }

  #wearTheSheet() {
    const sheet = this.#sheet;
    if (sheet === undefined || document.adoptedStyleSheets.includes(sheet))
      return;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }

  #takeTheSheetOff() {
    const sheet = this.#sheet;
    this.#sheet = undefined;
    if (sheet !== undefined)
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (each) => each !== sheet,
      );
  }
}
