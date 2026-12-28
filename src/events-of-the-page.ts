import type { Layer } from "pebble/src/layer";

export interface Steps {
  point: (part: Element | undefined) => void;
  pick: () => boolean;
  goBack: () => void;
  changeTheWords: () => void;
}

const presses = [
  "pointerdown",
  "mousedown",
  "pointerup",
  "mouseup",
  "click",
  "dblclick",
] as const;

const beginningsAndEndsOfAPress = [
  "mousedown",
  "mouseup",
  "keydown",
  "keyup",
] as const;

const longestDoublePress = 500;
const widestDoublePress = 5;

const touches = ["touchstart", "touchend"] as const;

const changesOfTheFocus = ["focusin", "focusout", "focus", "blur"] as const;

const eventsThatOnlyTheTooltipKeeps = [
  "contextmenu",
  "auxclick",
  "keypress",
  "keyup",
  "beforeinput",
  "input",
  "compositionstart",
  "compositionupdate",
  "compositionend",
  "copy",
  "cut",
  "paste",
] as const;

function keepFromThePage(event: Event) {
  event.stopImmediatePropagation();
}

function takeFromThePage(event: Event) {
  event.stopImmediatePropagation();
  event.preventDefault();
}

function elementOf(event: Event) {
  const [target] = event.composedPath();
  return target instanceof Element ? target : undefined;
}

function isOneWith(event: MouseEvent, before: MouseEvent | undefined) {
  return (
    before !== undefined &&
    event.timeStamp - before.timeStamp <= longestDoublePress &&
    Math.abs(event.clientX - before.clientX) <= widestDoublePress &&
    Math.abs(event.clientY - before.clientY) <= widestDoublePress
  );
}

function takeTheEscapeUntilItIsLetGo() {
  const letGo = new AbortController();
  const settings = { capture: true, signal: letGo.signal };
  const take = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    if (!event.repeat) letGo.abort();
    if (event.repeat || event.type === "keyup") takeFromThePage(event);
  };
  addEventListener("keydown", take, settings);
  addEventListener("keyup", take, settings);
}

export function listenToThePage(
  layer: Layer,
  steps: Steps,
  signal: AbortSignal,
) {
  const settings = { capture: true, signal };
  const isOfPebble = (event: Event) => elementOf(event) === layer.element;
  let lastPressInPebble: MouseEvent | undefined;
  let isOneWithThePressInPebble = false;
  let isEnterHeldFromAButton = false;

  const press = (event: MouseEvent) => {
    const isMadeByAKey = event.type === "click" && event.detail === 0;
    const isInTheTooltip =
      isOfPebble(event) &&
      (isMadeByAKey || layer.partOfThePageAt(event) === undefined);
    if (event.isTrusted && event.type === "pointerdown") {
      isOneWithThePressInPebble =
        !isInTheTooltip && isOneWith(event, lastPressInPebble);
      if (isInTheTooltip) lastPressInPebble = event;
    }
    if (isInTheTooltip) {
      const isOfThePressBefore = event.type === "click" && event.detail > 1;
      if (isOfThePressBefore) takeFromThePage(event);
      else keepFromThePage(event);
      return;
    }
    if (!event.isTrusted || event.button !== 0) return;
    if (event.type === "pointerdown") keepFromThePage(event);
    else takeFromThePage(event);
    if (isOneWithThePressInPebble && !isMadeByAKey) return;
    if (event.type === "pointerup" || isMadeByAKey) steps.pick();
  };

  const changeTheFocus = (event: FocusEvent) => {
    const part = elementOf(event);
    if (part === layer.element || event.relatedTarget === layer.element)
      keepFromThePage(event);
    if (event.type === "focusin" && part !== layer.element) steps.point(part);
  };

  const pressAKey = (event: KeyboardEvent) => {
    const isInTheTooltip = isOfPebble(event);
    if (isInTheTooltip) keepFromThePage(event);
    if (!event.isTrusted || event.isComposing) return;
    if (event.key === "Escape") {
      takeFromThePage(event);
      if (event.repeat) return;
      takeTheEscapeUntilItIsLetGo();
      steps.goBack();
    }
    if (event.key !== "Enter") return;
    const isOnAButton = layer.tooltip.hasTheFocusOnAButton();
    if (!event.repeat) isEnterHeldFromAButton = isInTheTooltip && isOnAButton;
    const isTaken = isInTheTooltip
      ? event.repeat && (isOnAButton || isEnterHeldFromAButton)
      : steps.pick();
    if (isTaken) takeFromThePage(event);
  };

  const keepWhatIsOfTheTooltip = (event: Event) => {
    if (!isOfPebble(event)) return;
    keepFromThePage(event);
    if (event.type === "input") steps.changeTheWords();
  };

  for (const kind of beginningsAndEndsOfAPress)
    addEventListener(
      kind,
      (event) => layer.tooltip.offered.notice(event),
      settings,
    );
  for (const kind of presses) addEventListener(kind, press, settings);
  for (const kind of touches) addEventListener(kind, keepFromThePage, settings);
  for (const kind of changesOfTheFocus)
    addEventListener(kind, changeTheFocus, settings);
  for (const kind of eventsThatOnlyTheTooltipKeeps)
    addEventListener(kind, keepWhatIsOfTheTooltip, settings);
  addEventListener("keydown", pressAKey, settings);
  addEventListener(
    "pointerover",
    (event) => {
      if (!isOfPebble(event)) steps.point(elementOf(event));
    },
    settings,
  );
  addEventListener(
    "pointermove",
    (event) => {
      if (isOfPebble(event)) steps.point(layer.partOfThePageAt(event));
    },
    settings,
  );
  addEventListener(
    "pointerout",
    (event) => {
      if (event.relatedTarget === null) steps.point(undefined);
    },
    settings,
  );
}
