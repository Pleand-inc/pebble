import { plain } from "code-checks/values/kind";
import { framesOfAPage } from "pebble/src/frames";
import { bytes, pixels } from "pebble/src/numbers";
import type { Bytes } from "pebble/src/numbers";
import type { OriginalPage } from "pebble/src/original-page";
import { partOf } from "pebble/src/part-of-a-page";
import { productsOnThePage } from "pebble/src/products";
import { shortSelectorTo, selectorsThatAlsoTake } from "pebble/src/selectors";
import { bytesOf } from "pebble/src/size-of-a-body";
import { collapsed, textsIn } from "pebble/src/texts";
import { valuesOfThePage } from "pebble/src/values-of-a-page";
import { isSeen, isTyped, isTextThatIsSeen } from "pebble/src/visibility";

export interface PageToRead {
  original: OriginalPage;
  originalText: (node: Text) => string;
  originalAddress: (image: Element) => string;
  ofPebble: Element | undefined;
}

const most = { elements: 60, texts: 100, images: 12, products: 60 } as const;

const mostAbove = 3;
const mostProperties = 80;
const longestText = 80;
const longestLook = 160;

const looksThatAreRead = [
  "color",
  "background-color",
  "background-image",
  "font-size",
  "font-weight",
  "font-family",
  "line-height",
  "letter-spacing",
  "text-align",
  "text-decoration-line",
  "display",
  "position",
  "flex-direction",
  "grid-template-columns",
  "gap",
  "order",
  "padding",
  "margin",
  "border-width",
  "border-style",
  "border-color",
  "border-radius",
  "box-shadow",
  "opacity",
] as const;

const usualLooks = new Set([
  "",
  "none",
  "normal",
  "0px",
  "0",
  "auto",
  "static",
  "start",
  "row",
  "1",
  "rgba(0, 0, 0, 0)",
]);

const writtenByTheShopFromItsProducts =
  '[id^="anchorBoxId_"], .xans-product-detaildesign, .headingArea h1, #totalProducts, .xans-order-list, .xans-board-listpackage';

function cut(text: string, length: typeof longestText | typeof longestLook) {
  return text.slice(0, length).toWellFormed();
}

function looksOf(element: Element) {
  const computed = getComputedStyle(element);
  const { width, height } = element.getBoundingClientRect();
  const hasABorder = computed.borderStyle !== "none";
  const read = looksThatAreRead.flatMap((property) => {
    const value = computed.getPropertyValue(property);
    const isUsual =
      usualLooks.has(value) || (property === "border-color" && !hasABorder);
    return isUsual ? [] : [[property, cut(value, longestLook)] as const];
  });
  return Object.fromEntries([
    ...read,
    ["size", `${Math.round(width)}x${Math.round(height)}`],
  ]);
}

function textThatIsSeenIn(element: Element) {
  return collapsed(
    textsIn(element)
      .filter(isTextThatIsSeen)
      .map(({ data }) => data)
      .join(" "),
  );
}

const loadsNothing = document.implementation.createHTMLDocument("");

function withoutWhatIsNotTold(element: Element) {
  const copy = loadsNothing.importNode(element, false);
  if (isTyped(element)) copy.removeAttribute("value");
  if (isTyped(element) || element.matches(framesOfAPage)) return copy;
  for (const child of element.childNodes)
    if (child instanceof Text) copy.append(child.data);
    else if (child instanceof Element && isSeen(child))
      copy.append(withoutWhatIsNotTold(child));
  return copy;
}

function partToTell(element: Element, { original }: PageToRead) {
  const told = withoutWhatIsNotTold(element);
  const { value: _, ...attributes } = partOf(element, original, {
    text: "",
    html: "",
  }).attributes;
  return {
    ...partOf(element, original, {
      text: textThatIsSeenIn(element),
      html: told.outerHTML,
    }),
    ...(isTyped(element) && { attributes }),
  };
}

function numberOfTheOneAbove(element: Element, elements: readonly Element[]) {
  const { parentElement } = element;
  const index = parentElement === null ? -1 : elements.indexOf(parentElement);
  return index === -1 ? undefined : index + 1;
}

function seenElements(
  elements: readonly Element[],
  { original, ofPebble }: PageToRead,
) {
  return elements.map((element, index) => {
    const twin = original.twinOf(element);
    return {
      number: index + 1,
      above: numberOfTheOneAbove(element, elements),
      selector: shortSelectorTo(twin),
      tag: element.localName,
      text: cut(textThatIsSeenIn(element), longestText),
      looks: looksOf(element),
      alike: selectorsThatAlsoTake(twin, ofPebble),
    };
  });
}

function seenTexts(scope: Element, page: PageToRead) {
  return textsIn(scope)
    .filter(
      (node) =>
        collapsed(node.data) !== "" &&
        node.parentElement?.closest(writtenByTheShopFromItsProducts) === null &&
        isTextThatIsSeen(node),
    )
    .slice(0, most.texts)
    .flatMap((node, index) => {
      const element = node.parentElement;
      return element === null
        ? []
        : [
            {
              number: index + 1,
              selector: shortSelectorTo(page.original.twinOf(element)),
              text: collapsed(node.data),
              original: collapsed(page.originalText(node)),
              element: partToTell(element, page),
            },
          ];
    });
}

function seenImages(scope: Element, page: PageToRead) {
  return [
    ...(scope instanceof HTMLImageElement ? [scope] : []),
    ...scope.querySelectorAll("img"),
  ]
    .filter(isSeen)
    .slice(0, most.images)
    .map((image, index) => ({
      number: index + 1,
      selector: shortSelectorTo(page.original.twinOf(image)),
      address: image.getAttribute("src") ?? "",
      original: page.originalAddress(image),
      description: image.alt,
      element: partToTell(image, page),
    }));
}

function seenProducts({ originalText }: PageToRead, chosen?: Element) {
  return productsOnThePage(originalText)
    .filter(({ scopes }) => scopes.some(isSeen))
    .filter(
      ({ scopes }) =>
        chosen === undefined ||
        scopes.some(
          (scope) => scope.contains(chosen) || chosen.contains(scope),
        ),
    )
    .slice(0, most.products)
    .map(({ number, name, price, scopes }) => ({
      number,
      name,
      price,
      isInTheChoice:
        chosen !== undefined && scopes.some((scope) => scope.contains(chosen)),
    }));
}

function rulesThatCanBeRead() {
  return [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...sheet.cssRules];
    } catch {
      return [];
    }
  });
}

function propertiesOfThePage() {
  const computed = getComputedStyle(document.documentElement);
  const names = rulesThatCanBeRead().flatMap((rule) =>
    rule instanceof CSSStyleRule && /^(?::root|html)$/u.test(rule.selectorText)
      ? [...rule.style].filter((name) => name.startsWith("--"))
      : [],
  );
  return Object.fromEntries(
    [...new Set(names)]
      .slice(0, mostProperties)
      .map((name) => [
        name,
        cut(computed.getPropertyValue(name).trim(), longestLook),
      ]),
  );
}

function around(element: Element, { ofPebble }: PageToRead) {
  const above = new Array<Element>();
  let at = element.parentElement;
  while (
    at !== null &&
    at !== document.documentElement &&
    above.length < mostAbove
  ) {
    above.push(at);
    at = at.parentElement;
  }
  const below = new Array<Element>();
  let row = [element];
  while (row.length > 0 && below.length < most.elements) {
    row = row
      .flatMap((each) => [...each.children])
      .filter((each) => each !== ofPebble && isSeen(each));
    below.push(...row);
  }
  return [element, ...above, ...below].slice(0, most.elements);
}

function namedPartsOfThePage({ ofPebble }: PageToRead) {
  const large = innerWidth * 40;
  return [...document.body.querySelectorAll("*")]
    .filter((element) => {
      if (element === ofPebble) return false;
      if (element.id === "" && element.classList.length === 0) return false;
      const { width, height } = element.getBoundingClientRect();
      return (
        (width * height > large || element.matches("button, [role=button]")) &&
        isSeen(element)
      );
    })
    .slice(0, most.elements);
}

function readAt(
  elements: readonly Element[],
  scope: Element,
  page: PageToRead,
) {
  return {
    title: document.title,
    width: pixels.of(innerWidth),
    elements: seenElements(elements, page),
    texts: seenTexts(scope, page),
    images: seenImages(scope, page),
    properties: propertiesOfThePage(),
    lines: [],
  };
}

type Lists = "elements" | "texts" | "images";

const lists = ["elements", "texts", "images"] as const satisfies Lists[];

function sizeInAList(entry: object) {
  return bytesOf([entry]);
}

function fittingIn<Read extends Record<Lists, object[]>>(
  whole: Read,
  room: Bytes,
) {
  const others = { ...whole, elements: [], texts: [], images: [] };
  const roomForTheLists = plain(room) - plain(bytesOf(others));
  const sizes = {
    elements: whole.elements.map(sizeInAList),
    texts: whole.texts.map(sizeInAList),
    images: whole.images.map(sizeInAList),
  } satisfies Record<Lists, unknown>;
  const sizeOf = (name: Lists) => plain(bytes.sum(sizes[name]));
  while (
    sizeOf("elements") + sizeOf("texts") + sizeOf("images") >
    roomForTheLists
  ) {
    const [largest] = lists.toSorted(
      (one, other) => sizeOf(other) - sizeOf(one),
    );
    if (largest === undefined || sizes[largest].pop() === undefined) break;
  }
  return {
    ...whole,
    elements: whole.elements.slice(0, sizes.elements.length),
    texts: whole.texts.slice(0, sizes.texts.length),
    images: whole.images.slice(0, sizes.images.length),
  };
}

export function seenAt(element: Element, page: PageToRead, room: Bytes) {
  return fittingIn(
    {
      ...readAt(around(element, page), element, page),
      products: seenProducts(page, element),
      values: [],
    },
    room,
  );
}

export function seenOfThePage(page: PageToRead, room: Bytes) {
  return fittingIn(
    {
      ...readAt(namedPartsOfThePage(page), document.body, page),
      products: seenProducts(page),
      values: valuesOfThePage(page.original),
    },
    room,
  );
}

export type Seen = ReturnType<typeof seenAt> | ReturnType<typeof seenOfThePage>;
