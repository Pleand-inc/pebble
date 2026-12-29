import { withItsAncestors } from "pebble/src/ancestors";
import type {
  ChangeOfAPlace,
  ChangeOfAProduct,
  Replacement,
  State,
} from "pebble/src/draft";
import type { OriginalPage } from "pebble/src/original-page";
import type { Goal, Goals } from "pebble/src/places";
import {
  placesOfAProduct,
  productsOnThePage,
  withThePrice,
} from "pebble/src/products";
import { collapsed, textsIn, withTheSpacesOf } from "pebble/src/texts";
import { want } from "pebble/src/written";
import type { Spot, Wanted, Written } from "pebble/src/written";

export interface PageToDrawOn {
  original: OriginalPage;
  written: Written;
}

function ownTextsFirst(element: Element) {
  const texts = textsIn(element);
  const own = texts.filter(({ parentNode }) => parentNode === element);
  return [...own, ...texts.filter((each) => !own.includes(each))];
}

function wantAText(
  wanted: Wanted,
  { selector, from, to }: Replacement,
  { original, written }: PageToDrawOn,
) {
  const isMeant = (text: string) => collapsed(text) === collapsed(from);
  for (const element of original.find(selector)) {
    const texts = ownTextsFirst(element).filter((node) => {
      const given = written.originalText(node);
      return isMeant(given) || isMeant(wanted.get(node)?.get("text") ?? given);
    });
    const [node] = texts;
    if (node !== undefined)
      want(wanted, node, {
        spot: "text",
        value: withTheSpacesOf(written.originalText(node), to),
      });
  }
}

function imagesAt(element: Element) {
  return element instanceof HTMLImageElement
    ? [element]
    : [...element.querySelectorAll("img")];
}

function isTheSameAddress(one: string, other: string) {
  const at = document.baseURI;
  if (one === other) return true;
  if (!URL.canParse(one, at) || !URL.canParse(other, at)) return false;
  return new URL(one, at).href === new URL(other, at).href;
}

function wantAnAddress(
  wanted: Wanted,
  { selector, from, to }: Replacement,
  { original, written }: PageToDrawOn,
) {
  for (const image of original.find(selector).flatMap(imagesAt)) {
    const given = written.originalAt(image, "src") ?? "";
    const now = wanted.get(image)?.get("src") ?? given;
    if (!isTheSameAddress(given, from) && !isTheSameAddress(now, from))
      continue;
    want(wanted, image, { spot: "src", value: to });
    const ofOtherSizes = [
      image,
      ...(image.closest("picture")?.querySelectorAll("source") ?? []),
    ].filter((each) => written.originalAt(each, "srcset") !== null);
    for (const each of ofOtherSizes)
      want(wanted, each, { spot: "srcset", value: "" });
  }
}

function wantAProduct(
  wanted: Wanted,
  { number, name, price, summary }: ChangeOfAProduct,
  { written }: PageToDrawOn,
) {
  const originalOf = (node: Text) => written.originalText(node);
  const wantAt = (nodes: Text[], valueOf: (text: string) => string) => {
    for (const node of nodes)
      want(wanted, node, { spot: "text", value: valueOf(originalOf(node)) });
  };
  const products = productsOnThePage(originalOf).filter(
    (each) => each.number === number,
  );
  for (const product of products) {
    const places = placesOfAProduct(product, originalOf);
    if (name !== undefined)
      wantAt(places.name, (text) => withTheSpacesOf(text, name));
    if (price !== undefined)
      wantAt(places.price, (text) => withThePrice(text, product.price, price));
    if (summary !== undefined)
      wantAt(places.summary, (text) => withTheSpacesOf(text, summary));
  }
}

export function wantedOf(states: readonly State[], page: PageToDrawOn) {
  const wanted = new Map<Text | Element, Map<Spot, string>>();
  for (const state of states)
    if (state.target === "product") wantAProduct(wanted, state, page);
    else if (state.target === "text") wantAText(wanted, state, page);
    else if (state.target === "image") wantAnAddress(wanted, state, page);
  return wanted;
}

function nearestTo(
  element: Element,
  holders: readonly Element[],
  { twinOf }: OriginalPage,
) {
  const twin = twinOf(element);
  const others = holders.filter((holder) => !twin.contains(twinOf(holder)));
  for (const around of withItsAncestors(twin)) {
    const found = others.find((holder) => around.contains(twinOf(holder)));
    if (found !== undefined) return found;
  }
  return undefined;
}

function childOf(into: Element, goals: Goals, { twinOf }: OriginalPage) {
  return (element: Element) => {
    const goal = goals.get(element);
    return goal?.kind === "moved"
      ? goal.into === into
      : twinOf(element).parentElement === twinOf(into);
  };
}

function goalOf(
  element: Element,
  state: ChangeOfAPlace,
  { goals, original }: { goals: Goals; original: OriginalPage },
) {
  if (state.target === "remove") return { kind: "gone" } satisfies Goal;
  const into = nearestTo(element, original.find(state.into), original);
  if (into === undefined) return undefined;
  if (state.before === undefined)
    return { kind: "moved", into, before: undefined } satisfies Goal;
  const before = original
    .find(state.before)
    .filter((each) => each !== element)
    .find(childOf(into, goals, original));
  return before === undefined
    ? undefined
    : ({ kind: "moved", into, before } satisfies Goal);
}

export function isAChangeOfAPlace(state: State): state is ChangeOfAPlace {
  return state.target === "move" || state.target === "remove";
}

export function goalsOf(states: readonly State[], original: OriginalPage) {
  const goals = new Map<Element, Goal>();
  for (const state of states.filter(isAChangeOfAPlace))
    for (const element of original.find(state.selector)) {
      const goal = goalOf(element, state, { goals, original });
      if (goal === undefined || element === document.documentElement) continue;
      goals.delete(element);
      goals.set(element, goal);
    }
  return goals;
}
