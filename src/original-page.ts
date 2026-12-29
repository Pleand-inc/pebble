import type { Places } from "pebble/src/places";
import type { Written } from "pebble/src/written";

export interface OriginalPage {
  find: (selector: string) => Element[];
  twinOf: (element: Element) => Element;
}

export const thePageItself = {
  find: (selector) => [...document.querySelectorAll(selector)],
  twinOf: (element) => element,
} satisfies OriginalPage;

export interface Drawn {
  places: Places;
  written: Written;
  ofPebble: Element;
}

export function copyOfThePage({ places, written, ofPebble }: Drawn) {
  const copy = document.implementation.createHTMLDocument("");
  const twins = new Map<Element, Element>();
  const elements = new Map<Element, Element>();

  const originalOf = (node: Node) => {
    if (node === ofPebble) return undefined;
    const placed = places.elementAt(node);
    if (placed !== undefined) return placed;
    return node instanceof Element && places.isElsewhere(node)
      ? undefined
      : node;
  };

  const copyOf = (element: Element) => {
    const twin = copy.importNode(element, false);
    twins.set(element, twin);
    elements.set(twin, element);
    if (element.matches("img, source"))
      for (const spot of ["src", "srcset"] as const) {
        const given = written.originalAt(element, spot);
        if (given !== null) twin.setAttribute(spot, given);
      }
    for (const child of element.childNodes) {
      const original = originalOf(child);
      if (original instanceof Element) twin.append(copyOf(original));
      else if (original instanceof Text)
        twin.append(written.originalText(original));
    }
    return twin;
  };

  copy.documentElement.replaceWith(copyOf(document.documentElement));
  return {
    find: (selector) =>
      [...copy.querySelectorAll(selector)].flatMap(
        (twin) => elements.get(twin) ?? [],
      ),
    twinOf: (element) => twins.get(element) ?? element,
  } satisfies OriginalPage;
}
