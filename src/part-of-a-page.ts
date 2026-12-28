import type { Part, Picked } from "pebble/src/protocol";

const longest = { attribute: 1_000, text: 2_000, html: 20_000 } as const;

function cut(text: string, kind: keyof typeof longest) {
  return text.slice(0, longest[kind]).toWellFormed();
}

function stepTo(element: Element) {
  const id = element.id === "" ? "" : (`#${CSS.escape(element.id)}` as const);
  const classes = Array.from(
    element.classList,
    (name) => `.${CSS.escape(name)}` as const,
  );
  const siblings = [...(element.parentNode?.children ?? [element])];
  const place = siblings.indexOf(element) + 1;
  return `${CSS.escape(element.localName)}${id}${classes.join("")}:nth-child(${place})` as const;
}

function selectorTo(element: Element) {
  const steps = [stepTo(element)];
  let parent = element.parentElement;
  while (parent !== null) {
    steps.unshift(stepTo(parent));
    parent = parent.parentElement;
  }
  return steps.join(" > ");
}

function pathTo(element: Element) {
  const path = [selectorTo(element)];
  let root = element.getRootNode();
  while (root instanceof ShadowRoot) {
    path.unshift(selectorTo(root.host));
    root = root.host.getRootNode();
  }
  return path;
}

function textOf(element: Element) {
  return element instanceof HTMLElement
    ? element.innerText
    : element.textContent;
}

export function pickedPart(element: Element, ofPebble: Element) {
  const html = element.contains(ofPebble)
    ? element.outerHTML.replace(ofPebble.outerHTML, "")
    : element.outerHTML;
  const part = {
    tag: element.localName,
    attributes: Object.fromEntries(
      Array.from(element.attributes, ({ name, value }) => [
        name,
        cut(value, "attribute"),
      ]),
    ),
    path: pathTo(element),
    text: cut(textOf(element).trim(), "text"),
    html: cut(html, "html"),
  } satisfies Part;
  return { page: location.href, part } satisfies Picked;
}
