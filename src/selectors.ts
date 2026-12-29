import { withItsAncestors } from "pebble/src/ancestors";
import { howMany } from "pebble/src/numbers";

const classesOfAMoment =
  /^(?:xans-(?:element-|record-)|swiper-slide-.+|displaynone$|.*(?:active|selected|current|hover|focus|open|on)$)/u;

const mostSelectors = 6;

function placeAmongItsSiblings(element: Element) {
  const siblings = element.parentNode?.children ?? [element];
  return Array.prototype.indexOf.call(siblings, element) + 1;
}

function stepTo(element: Element) {
  const id = element.id === "" ? "" : (`#${CSS.escape(element.id)}` as const);
  const classes = Array.from(
    element.classList,
    (name) => `.${CSS.escape(name)}` as const,
  );
  return `${CSS.escape(element.localName)}${id}${classes.join("")}:nth-child(${placeAmongItsSiblings(element)})` as const;
}

export function selectorTo(element: Element) {
  return withItsAncestors(element).toReversed().map(stepTo).join(" > ");
}

function countIn(element: Element, selector: string) {
  return element.ownerDocument.querySelectorAll(selector).length;
}

function hasAnIdOfItsOwn(element: Element) {
  return (
    element.id !== "" && countIn(element, `#${CSS.escape(element.id)}`) === 1
  );
}

function shortStepTo(element: Element, index: keyof Element[]) {
  if (hasAnIdOfItsOwn(element)) return `#${CSS.escape(element.id)}` as const;
  const name = CSS.escape(element.localName);
  return index === 0
    ? name
    : (`${name}:nth-child(${placeAmongItsSiblings(element)})` as const);
}

export function shortSelectorTo(element: Element) {
  const line = withItsAncestors(element);
  const last = line.findIndex(
    (each) => each.localName === "body" || hasAnIdOfItsOwn(each),
  );
  return (last === -1 ? line : line.slice(0, last + 1))
    .toReversed()
    .map(shortStepTo)
    .join(" > ");
}

function classesOf(element: Element) {
  return Array.from(element.classList).filter(
    (name) => !classesOfAMoment.test(name),
  );
}

function countBeside(
  element: Element,
  selector: string,
  ofPebble: Element | undefined,
) {
  const isTakenToo =
    ofPebble?.ownerDocument === element.ownerDocument &&
    ofPebble.isConnected &&
    ofPebble.matches(selector);
  return howMany.of(countIn(element, selector) - (isTakenToo ? 1 : 0));
}

export function selectorsThatAlsoTake(element: Element, ofPebble?: Element) {
  const own = classesOf(element).map((name) => `.${CSS.escape(name)}` as const);
  const [ofItself = element.localName] = own;
  const [ofTheOneAbove] = withItsAncestors(element).slice(1).flatMap(classesOf);
  const selectors = new Set([
    ...(own.length > 1 ? [own.join("")] : []),
    ...own,
    ...(ofTheOneAbove === undefined
      ? []
      : [`.${CSS.escape(ofTheOneAbove)} ${ofItself}` as const]),
    ...(own.length === 0 ? [element.localName] : []),
  ]);
  return Object.fromEntries(
    [...selectors]
      .slice(0, mostSelectors)
      .map((selector) => [selector, countBeside(element, selector, ofPebble)]),
  );
}
