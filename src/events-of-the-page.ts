import type { Layer } from "pebble/src/layer";
import type { Pressed } from "pebble/src/place-of-a-press";

export interface Steps {
  isPointing: () => boolean;
  point: (part: Element | undefined) => void;
  pick: (press: Pressed | undefined) => boolean;
  goBack: () => boolean;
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

const eventsThatOnlyPebbleKeeps = [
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
    const isInPebble =
      isOfPebble(event) &&
      (isMadeByAKey || layer.partOfThePageAt(event) === undefined);
    if (event.isTrusted && event.type === "pointerdown") {
      isOneWithThePressInPebble =
        !isInPebble && isOneWith(event, lastPressInPebble);
      if (isInPebble) lastPressInPebble = event;
    }
    if (isInPebble) {
      const isOfThePressBefore = event.type === "click" && event.detail > 1;
      if (isOfThePressBefore) takeFromThePage(event);
      else keepFromThePage(event);
      return;
    }
    if (!steps.isPointing() || !event.isTrusted || event.button !== 0) return;
    if (event.type === "pointerdown") keepFromThePage(event);
    else takeFromThePage(event);
    if (isOneWithThePressInPebble && !isMadeByAKey) return;
    if (isMadeByAKey) steps.pick(undefined);
    else if (event.type === "pointerup") steps.pick(event);
  };

  const changeTheFocus = (event: FocusEvent) => {
    const part = elementOf(event);
    if (part === layer.element || event.relatedTarget === layer.element)
      keepFromThePage(event);
    if (event.type === "focusin" && part !== layer.element) steps.point(part);
  };

  const pressAKey = (event: KeyboardEvent) => {
    const isInPebble = isOfPebble(event);
    if (isInPebble) keepFromThePage(event);
    if (!event.isTrusted || event.isComposing) return;
    if (event.key === "Escape" && !event.repeat && steps.goBack()) {
      takeFromThePage(event);
      takeTheEscapeUntilItIsLetGo();
    }
    if (event.key !== "Enter") return;
    const isOnAButton = layer.hasTheFocusOnAButton();
    if (!event.repeat) isEnterHeldFromAButton = isInPebble && isOnAButton;
    const isTaken = isInPebble
      ? event.repeat && (isOnAButton || isEnterHeldFromAButton)
      : steps.pick(undefined);
    if (isTaken) takeFromThePage(event);
  };

  const keepWhatIsOfPebble = (event: Event) => {
    if (!isOfPebble(event)) return;
    keepFromThePage(event);
    if (event.type === "input") steps.changeTheWords();
  };

  const touch = (event: TouchEvent) => {
    if (steps.isPointing() || isOfPebble(event)) keepFromThePage(event);
  };

  for (const kind of beginningsAndEndsOfAPress)
    addEventListener(
      kind,
      (event) => {
        for (const offered of layer.offered) offered.notice(event);
      },
      settings,
    );
  for (const kind of presses) addEventListener(kind, press, settings);
  for (const kind of touches) addEventListener(kind, touch, settings);
  for (const kind of changesOfTheFocus)
    addEventListener(kind, changeTheFocus, settings);
  for (const kind of eventsThatOnlyPebbleKeeps)
    addEventListener(kind, keepWhatIsOfPebble, settings);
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
