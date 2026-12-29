import { plain } from "code-checks/values/kind";
import { numberOfAProduct, price as aPrice } from "pebble/src/numbers";
import type { NumberOfAProduct, Price } from "pebble/src/numbers";
import { collapsed, textsIn } from "pebble/src/texts";

export type OriginalText = (node: Text) => string;

interface Product {
  number: NumberOfAProduct;
  name: string;
  price: Price;
  scopes: Element[];
}

const itemOfAList = '[id^="anchorBoxId_"]';

const placesOnItsPage = [
  ".headingArea",
  ".xans-product-detaildesign",
  "#totalProducts",
];

const rows = "li, tr";
const labelOfARow = ".title, th";

const labels = {
  price: ["판매가", "판매가격"],
  former: ["소비자가", "소비자가격", "정가", "시중가"],
  summary: ["상품요약정보", "상품간략설명", "상품요약설명"],
} as const;

const numberInTheAddress = /\/product\/[^/]+\/(\d+)(?:\/|$)/u;

function digitsIn(text: string | null | undefined) {
  const digits = (text ?? "").replace(/\.\d+$/u, "").replaceAll(/\D/gu, "");
  return digits === "" ? undefined : Number(digits);
}

function contentOf(selector: string) {
  return document.querySelector(selector)?.getAttribute("content");
}

function labelAt(node: Text) {
  const row = node.parentElement?.closest(rows);
  const label = [...(row?.querySelectorAll(labelOfARow) ?? [])].find(
    (each) => each.closest(rows) === row,
  );
  return (label?.textContent ?? "").replaceAll(/[\s:]/gu, "");
}

function isALabel(node: Text) {
  return node.parentElement?.closest(labelOfARow) != null;
}

function hasTheLabel(node: Text, names: readonly string[]) {
  return !isALabel(node) && names.includes(labelAt(node));
}

function nameInAnItem(item: Element, originalOf: OriginalText) {
  const image = item.querySelector<HTMLImageElement>(
    'img[id^="eListPrdImage"]',
  );
  if (image !== null && image.alt.trim() !== "") return collapsed(image.alt);
  const [name] = [...item.querySelectorAll(".name a, .name")]
    .flatMap((each) => textsIn(each))
    .filter((node) => !isALabel(node))
    .map((node) => collapsed(originalOf(node)))
    .filter((text) => text !== "" && text !== ":");
  return name ?? "";
}

function priceWithItsLabel(scopes: Element[], originalOf: OriginalText) {
  const node = scopes
    .flatMap((scope) => textsIn(scope))
    .find(
      (each) =>
        hasTheLabel(each, labels.price) &&
        digitsIn(originalOf(each)) !== undefined,
    );
  return node && digitsIn(originalOf(node));
}

function productOfAnItem(item: Element, originalOf: OriginalText) {
  const number = Number(item.id.slice("anchorBoxId_".length));
  if (!numberOfAProduct.is(number)) return undefined;
  const written = item
    .querySelector("[ec-data-price]")
    ?.getAttribute("ec-data-price");
  return {
    number: numberOfAProduct.of(number),
    name: nameInAnItem(item, originalOf),
    price: aPrice.of(
      digitsIn(written) ?? priceWithItsLabel([item], originalOf) ?? 0,
    ),
    scopes: [item],
  } satisfies Product;
}

function numberOfThePage() {
  const written =
    contentOf('meta[property="product:productId"]') ??
    new URLSearchParams(location.search).get("product_no") ??
    numberInTheAddress.exec(location.pathname)?.[1];
  return written == null || !/^\d+$/u.test(written)
    ? undefined
    : numberOfAProduct.of(Number(written));
}

function nameOfThePage(scopes: Element[], originalOf: OriginalText) {
  const [heading] = scopes
    .flatMap((scope) => [...scope.querySelectorAll("h1, h2, h3")])
    .flatMap((each) => textsIn(each))
    .map((node) => collapsed(originalOf(node)))
    .filter((text) => text !== "");
  const title = contentOf('meta[property="og:title"]')?.replace(
    / - [^-]*$/u,
    "",
  );
  return heading ?? collapsed(title ?? "");
}

function productOfThePage(originalOf: OriginalText) {
  const number = numberOfThePage();
  const scopes = placesOnItsPage.flatMap((place) => [
    ...document.querySelectorAll(place),
  ]);
  if (number === undefined || scopes.length === 0) return undefined;
  const written = contentOf('meta[property="product:price:amount"]');
  return {
    number,
    name: nameOfThePage(scopes, originalOf),
    price: aPrice.of(
      digitsIn(written) ?? priceWithItsLabel(scopes, originalOf) ?? 0,
    ),
    scopes,
  } satisfies Product;
}

export function productsOnThePage(originalOf: OriginalText) {
  return [
    ...[...document.querySelectorAll(itemOfAList)].map((item) =>
      productOfAnItem(item, originalOf),
    ),
    productOfThePage(originalOf),
  ].filter((each) => each !== undefined);
}

function amountIn(text: string, price: Price) {
  const found = [...text.matchAll(/\d[\d,]*/gu)].filter(
    ([digits]) => digitsIn(digits) === plain(price),
  );
  return found.length === 1 ? found[0] : undefined;
}

export function withThePrice(text: string, before: Price, price: Price) {
  const amount = amountIn(text, before);
  if (amount === undefined) return text;
  const [digits] = amount;
  const isGrouped = digits.includes(",") || plain(before) < 1_000;
  const written = isGrouped
    ? plain(price).toLocaleString("ko-KR")
    : String(plain(price));
  return `${text.slice(0, amount.index)}${written}${text.slice(amount.index + digits.length)}` as const;
}

export function placesOfAProduct(
  { name, price, scopes }: Product,
  originalOf: OriginalText,
) {
  const nodes = scopes.flatMap((scope) => textsIn(scope));
  return {
    name: nodes.filter(
      (node) => name !== "" && collapsed(originalOf(node)) === name,
    ),
    price: nodes.filter(
      (node) =>
        !hasTheLabel(node, labels.former) &&
        amountIn(originalOf(node), price) !== undefined,
    ),
    summary: nodes.filter(
      (node) =>
        hasTheLabel(node, labels.summary) && collapsed(originalOf(node)) !== "",
    ),
  };
}
