import { plain, quotientIn } from "code-checks/values/kind";
import { pixels, share } from "pebble/src/numbers";
import type { Pixels } from "pebble/src/numbers";
import type { OriginalPage } from "pebble/src/original-page";
import type { Place } from "pebble/src/protocol";
import { shortSelectorTo } from "pebble/src/selectors";

export type Pressed = Pick<MouseEvent, "clientX" | "clientY">;

const middle = share.of(0.5);

function hostInThePage(part: Element) {
  let element = part;
  let root = element.getRootNode();
  while (root instanceof ShadowRoot) {
    element = root.host;
    root = element.getRootNode();
  }
  return element;
}

function shareOf(distance: DOMRectReadOnly["x"], whole: Pixels) {
  const within = Math.min(Math.max(distance, 0), plain(whole));
  return quotientIn(share, pixels.of(within), whole) ?? middle;
}

export function placeIn(
  part: Element,
  { twinOf }: OriginalPage,
  press: Pressed | undefined,
) {
  const host = hostInThePage(part);
  const { x, y, width, height } = host.getBoundingClientRect();
  return {
    selector: shortSelectorTo(twinOf(host)),
    at:
      press === undefined
        ? { x: middle, y: middle }
        : {
            x: shareOf(press.clientX - x, pixels.of(width)),
            y: shareOf(press.clientY - y, pixels.of(height)),
          },
  } satisfies Place;
}
