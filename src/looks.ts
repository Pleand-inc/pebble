import type { Look } from "pebble/src/draft";
import type { OriginalPage } from "pebble/src/original-page";
import { thePageItself } from "pebble/src/original-page";
import { shortSelectorTo } from "pebble/src/selectors";

export type LooksOfAChange = Pick<Look, "selector" | "looks" | "within">[];

const placeholder = "pebble-has-no-selector";

const endThatThePageAloneKnows =
  /(?:::?(?:before|after|first-line|first-letter|placeholder|marker|selection|backdrop|file-selector-button|hover|focus|focus-visible|focus-within|active|visited|-webkit-[a-z-]+))+$/iu;

const partsBetweenCommas =
  /(?:[^,()[\]"'\\]|\\.|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^()"']|"[^"]*"|'[^']*'|\([^()]*\))*\)|\[(?:[^\]"']|"[^"]*"|'[^']*')*\])+/gu;

function isTheSame(one: readonly Element[], other: readonly Element[]) {
  return (
    one.length === other.length &&
    one.every((element, index) => element === other[index])
  );
}

function selectorOnThePage(selector: string, original: OriginalPage) {
  const [end = ""] = endThatThePageAloneKnows.exec(selector) ?? [];
  const written = selector.slice(0, selector.length - end.length).trim();
  const isWithoutAName = written === "" || /[\s>+~]$/u.test(written);
  const base = [written, isWithoutAName ? "*" : ""].join("");
  const meant = original.find(base);
  if (isTheSame(meant, thePageItself.find(base))) return [selector];
  return meant
    .filter((element) => element.isConnected)
    .map((element) => `${shortSelectorTo(element)}${end}` as const);
}

export function looksOnThePage(looks: LooksOfAChange, original: OriginalPage) {
  if (original === thePageItself) return looks;
  return looks.map((look) => ({
    ...look,
    selector: (look.selector.match(partsBetweenCommas) ?? [])
      .flatMap((part) => selectorOnThePage(part.trim(), original))
      .join(", "),
  })) satisfies LooksOfAChange;
}

function ruleIn(holder: CSSLayerBlockRule, within: string | undefined) {
  const at = holder.cssRules.length;
  if (within === undefined) {
    holder.insertRule(`${placeholder} {}`, at);
    return holder.cssRules[at];
  }
  holder.insertRule(`@media all { ${placeholder} {} }`, at);
  const condition = holder.cssRules[at];
  if (!(condition instanceof CSSMediaRule)) return undefined;
  condition.media.mediaText = within;
  return condition.cssRules[0];
}

function writeALook(
  holder: CSSLayerBlockRule,
  { selector, looks, within }: LooksOfAChange[number],
) {
  if (selector === "") return;
  const rule = ruleIn(holder, within);
  if (!(rule instanceof CSSStyleRule)) return;
  rule.selectorText = selector;
  for (const [property, value] of Object.entries(looks))
    rule.style.setProperty(property, value, "important");
}

export function sheetOfTheLooks(changes: readonly LooksOfAChange[]) {
  const sheet = new CSSStyleSheet();
  for (const [index, looks] of changes.toReversed().entries()) {
    const at = sheet.insertRule(
      `@layer pebble-${index} {}`,
      sheet.cssRules.length,
    );
    const layer = sheet.cssRules[at];
    if (layer instanceof CSSLayerBlockRule)
      for (const look of looks) writeALook(layer, look);
  }
  return sheet;
}
