import type { OriginalPage } from "pebble/src/original-page";
import type { Part, Picked } from "pebble/src/protocol";
import { selectorTo } from "pebble/src/selectors";

const longest = { attribute: 1_000, text: 2_000, html: 20_000 } as const;

function cut(text: string, kind: keyof typeof longest) {
  return text.slice(0, longest[kind]).toWellFormed();
}

function pathTo(element: Element, { twinOf }: OriginalPage) {
  const path = [selectorTo(twinOf(element))];
  let root = element.getRootNode();
  while (root instanceof ShadowRoot) {
    path.unshift(selectorTo(twinOf(root.host)));
    root = root.host.getRootNode();
  }
  return path;
}

function textOf(element: Element) {
  return element instanceof HTMLElement
    ? element.innerText
    : element.textContent;
}

export function partOf(
  element: Element,
  original: OriginalPage,
  { text, html }: Pick<Part, "text" | "html">,
) {
  return {
    tag: element.localName,
    attributes: Object.fromEntries(
      Array.from(element.attributes, ({ name, value }) => [
        name,
        cut(value, "attribute"),
      ]),
    ),
    path: pathTo(element, original),
    text: cut(text.trim(), "text"),
    html: cut(html, "html"),
  } satisfies Part;
}

export function pickedPart(
  element: Element,
  original: OriginalPage,
  ofPebble: Element,
) {
  const html = element.contains(ofPebble)
    ? element.outerHTML.replace(ofPebble.outerHTML, "")
    : element.outerHTML;
  return {
    page: location.href,
    part: partOf(element, original, { text: textOf(element), html }),
  } satisfies Picked;
}
