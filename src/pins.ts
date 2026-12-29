import type { Box } from "pebble/src/boxes";
import { iconOf } from "pebble/src/icons";
import { words } from "pebble/src/words";

export type Point = Pick<Box, "x" | "y">;

export interface Pin {
  conversation: string;
  name: string;
  state: "usual" | "working" | "new";
  point: Point;
}

const size = 32;
const distance = 2;

function nameOf({ name, state }: Pin) {
  return state === "usual" ? name : (`${name}, ${words.talk[state]}` as const);
}

function doesMeet(one: Point, other: Point) {
  return (
    Math.abs(one.x - other.x) < size + distance &&
    Math.abs(one.y - other.y) < size + distance
  );
}

function placesBeside({ x, y }: Point) {
  const step = size + distance;
  const fits = Math.max(1, Math.floor(innerWidth / step));
  const steps = Array.from({ length: fits }, (_, index) => index * step);
  return [y, y + step, y - step].flatMap((row) =>
    [...steps.map((each) => x + each), ...steps.map((each) => x - each)]
      .filter((each) => each >= 0 && each + size <= innerWidth)
      .map((each) => ({ x: each, y: row })),
  );
}

function besideTheOthers(corner: Point, others: readonly Point[]) {
  const isFree = (place: Point) =>
    !others.some((other) => doesMeet(place, other));
  if (isFree(corner)) return corner;
  return placesBeside(corner).find(isFree) ?? corner;
}

function cornersOf(pins: readonly Pin[]) {
  const corners = new Array<Point>();
  for (const { point } of pins) {
    const highest = -scrollY;
    const wanted = {
      x: Math.min(point.x, Math.max(point.x - size, innerWidth - size)),
      y: Math.max(highest, point.y - size),
    };
    corners.push(besideTheOthers(wanted, corners));
  }
  return corners;
}

export class Pins {
  readonly element = document.createElement("form");
  readonly #buttons = new Map<string, HTMLButtonElement>();

  constructor() {
    this.element.className = "pins";
  }

  whenPressed(open: (conversation: string) => void) {
    this.element.addEventListener("submit", (event) => {
      event.preventDefault();
      for (const [conversation, button] of this.#buttons)
        if (button === event.submitter) open(conversation);
    });
  }

  show(pins: readonly Pin[]) {
    const corners = cornersOf(pins);
    const wanted = new Set(pins.map(({ conversation }) => conversation));
    for (const [conversation, button] of this.#buttons)
      if (!wanted.has(conversation)) {
        button.remove();
        this.#buttons.delete(conversation);
      }
    for (const [index, pin] of pins.entries()) {
      const button = this.#buttonOf(pin.conversation);
      const { x, y } = corners[index] ?? pin.point;
      const place = `translate(${x}px, ${y}px)` as const;
      const name = nameOf(pin);
      if (button.style.transform !== place) button.style.transform = place;
      if (button.className !== pin.state) button.className = pin.state;
      if (button.ariaLabel !== name) button.ariaLabel = name;
    }
  }

  #buttonOf(conversation: string) {
    const before = this.#buttons.get(conversation);
    if (before !== undefined) return before;
    const button = document.createElement("button");
    button.append(iconOf("message"));
    this.#buttons.set(conversation, button);
    this.element.append(button);
    return button;
  }
}
