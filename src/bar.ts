import { plain } from "code-checks/values/kind";
import { iconOf } from "pebble/src/icons";
import type { NameOfAnIcon } from "pebble/src/icons";
import { howMany } from "pebble/src/numbers";
import type { HowMany } from "pebble/src/numbers";
import { words } from "pebble/src/words";

export type Tool = keyof typeof words.bar.tools;

export interface FaceOfTheBar {
  tools: readonly Tool[];
  on: readonly Tool[];
  waiting: HowMany;
}

const icons = {
  point: "message",
  chat: "page",
  firstPage: "eye",
  takeBack: "back",
  list: "merge",
} as const satisfies Record<Tool, NameOfAnIcon>;

const toolsInTheirOrder = [
  "point",
  "chat",
  "firstPage",
  "takeBack",
  "list",
] as const satisfies Tool[];

const areTurnedOn = new Set<Tool>(["point", "firstPage"]);

function write(element: HTMLElement, name: string, value: string) {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

function madeButton(tool: Tool) {
  const button = document.createElement("button");
  const name = document.createElement("span");
  name.className = "name";
  name.ariaHidden = "true";
  name.textContent = words.bar.tools[tool];
  button.ariaLabel = words.bar.tools[tool];
  button.append(iconOf(icons[tool]), name);
  return { tool, button };
}

export class Bar {
  readonly element = document.createElement("form");
  readonly #count = document.createElement("span");
  readonly #buttons = toolsInTheirOrder.map(madeButton);

  constructor() {
    this.element.className = "bar";
    this.element.role = "toolbar";
    this.element.ariaLabel = words.bar.title;
    this.element.append(...this.#buttons.map(({ button }) => button));
    this.#count.className = "count";
    this.#count.ariaHidden = "true";
    this.#buttonOf("list")?.append(this.#count);
    this.#buttonOf("list")?.setAttribute("aria-haspopup", "dialog");
  }

  whenPressed(press: (tool: Tool) => void) {
    this.element.addEventListener("submit", (event) => {
      event.preventDefault();
      const pressed = this.#buttons.find(
        ({ button }) => button === event.submitter,
      );
      if (pressed !== undefined) press(pressed.tool);
    });
  }

  show({ tools, on, waiting }: FaceOfTheBar) {
    const count = waiting === howMany.of(0) ? "" : String(plain(waiting));
    for (const { tool, button } of this.#buttons) {
      const isOn = String(on.includes(tool));
      button.hidden = !tools.includes(tool);
      if (tool === "list") write(button, "aria-expanded", isOn);
      if (areTurnedOn.has(tool)) write(button, "aria-pressed", isOn);
      if (tool === "list")
        write(
          button,
          "aria-label",
          [words.bar.tools.list, count].join(" ").trim(),
        );
    }
    if (this.#count.textContent !== count) this.#count.textContent = count;
    this.#count.hidden = count === "";
  }

  focusOn(tool: Tool) {
    this.#buttonOf(tool)?.focus({ preventScroll: true });
  }

  #buttonOf(tool: Tool) {
    return this.#buttons.find((each) => each.tool === tool)?.button;
  }
}
