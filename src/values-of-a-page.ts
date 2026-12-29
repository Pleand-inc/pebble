import type { OriginalPage } from "pebble/src/original-page";
import { selectorsThatAlsoTake } from "pebble/src/selectors";
import { collapsed } from "pebble/src/texts";
import { isSeen } from "pebble/src/visibility";

interface Found {
  property: string;
  value: string;
  elements: Element[];
}

const mostElements = 3_000;
const mostValues = 48;
const mostSelectors = 12;
const mostElementsToName = 200;
const largestIcon = 48;
const longestTextOfAButton = 30;
const noColor = "rgba(0, 0, 0, 0)";

const firstToTell = new Set(["icon", "button"]);

function holdsItsOwnText(element: Element) {
  return [...element.childNodes].some(
    (node) => node instanceof Text && collapsed(node.data) !== "",
  );
}

function isLikeAButton(element: Element) {
  if (element.matches("button, input[type=submit], input[type=button]"))
    return true;
  if (!element.matches("a, span[class*=btn i], [role=button]")) return false;
  const { backgroundColor, borderTopWidth } = getComputedStyle(element);
  return (
    collapsed(element.textContent).length < longestTextOfAButton &&
    (backgroundColor !== noColor || borderTopWidth !== "0px")
  );
}

function isAnIcon(element: Element) {
  const { width, height } = element.getBoundingClientRect();
  if (width > largestIcon || height > largestIcon) return false;
  return (
    element.localName === "svg" ||
    [undefined, "::before", "::after"].some((part) =>
      getComputedStyle(element, part).backgroundImage.includes("url("),
    )
  );
}

function valuesOf(element: Element) {
  const computed = getComputedStyle(element);
  const values = new Map<string, string>();
  if (isAnIcon(element))
    values.set("icon", "a small picture that is drawn as a background");
  if (isLikeAButton(element))
    values.set(
      "button",
      `background ${computed.backgroundColor}, border-radius ${computed.borderRadius}`,
    );
  if (holdsItsOwnText(element)) {
    values.set("color", computed.color);
    values.set("font-size", computed.fontSize);
    values.set("font-family", computed.fontFamily);
  }
  if (computed.backgroundColor !== noColor)
    values.set("background-color", computed.backgroundColor);
  if (computed.borderTopWidth !== "0px" || computed.borderBottomWidth !== "0px")
    values.set("border-color", computed.borderBottomColor);
  return values;
}

function selectorsOf(elements: readonly Element[], { twinOf }: OriginalPage) {
  const counted = Map.groupBy(
    elements
      .slice(0, mostElementsToName)
      .flatMap((element) =>
        Object.keys(selectorsThatAlsoTake(twinOf(element))).slice(-1),
      ),
    (selector) => selector,
  );
  return Object.fromEntries(
    [...counted]
      .map(([selector, taken]) => [selector, taken.length] as const)
      .toSorted(([, one], [, other]) => other - one)
      .slice(0, mostSelectors),
  );
}

export function valuesOfThePage(original: OriginalPage) {
  const found = new Map<string, Found>();
  const elements = [...document.body.querySelectorAll("*")]
    .filter(isSeen)
    .slice(0, mostElements);
  for (const element of elements)
    for (const [property, value] of valuesOf(element)) {
      const key = `${property} ${value}` as const;
      const before = found.get(key);
      if (before === undefined)
        found.set(key, { property, value, elements: [element] });
      else before.elements.push(element);
    }
  return [...found.values()]
    .toSorted(
      (one, other) =>
        Number(firstToTell.has(other.property)) -
          Number(firstToTell.has(one.property)) ||
        other.elements.length - one.elements.length,
    )
    .slice(0, mostValues)
    .map(({ property, value, elements: those }) => ({
      property,
      value,
      count: those.length,
      selectors: selectorsOf(those, original),
    }));
}
