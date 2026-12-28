import { standingOf } from "pebble/src/conversation";
import type { Request } from "pebble/src/conversation";
import {
  acts,
  isOfAnotherPage,
  sentenceOf,
  textOf,
} from "pebble/src/how-it-stands";
import type { PageOfATab } from "pebble/src/page-of-a-tab";
import type { Standing } from "pebble/src/standing";
import { words } from "pebble/src/words";

const labels = {
  signIn: words.acts.signIn,
  connect: words.acts.connect,
  reload: words.acts.reload,
  stop: words.acts.stop,
  sendAgain: words.chat.sendAgain,
} as const;

export type ActOfTheChat = keyof typeof labels;

const actsInTheirOrder = [
  "signIn",
  "connect",
  "reload",
  "stop",
  "sendAgain",
] as const satisfies ActOfTheChat[];

const leadsToAnotherTab = new Set<ActOfTheChat>(["signIn", "connect"]);

interface View {
  standing: Standing;
  page: PageOfATab | undefined;
  answeredAt: string | undefined;
}

export interface Around {
  press: (act: ActOfTheChat) => void;
  takeTheFocus: () => void;
}

function wasLoadedAfterTheAnswer({ standing, page, answeredAt = "" }: View) {
  return (
    standing.outcome.kind === "changed" &&
    page !== undefined &&
    !isOfAnotherPage(standing, page.address) &&
    page.loadedAt > answeredAt
  );
}

function actsOf(view: View) {
  const { standing, page } = view;
  const act = acts[standing.outcome.kind];
  if (act === "signIn" || act === "connect")
    return [act, standing.isWaiting ? "stop" : "sendAgain"] as const;
  if (standing.isWaiting) return ["stop"] as const;
  if (act === "send")
    return standing.outcome.kind === "said" ? [] : (["sendAgain"] as const);
  const isSeen =
    isOfAnotherPage(standing, page?.address) || wasLoadedAfterTheAnswer(view);
  return isSeen ? [] : (["reload"] as const);
}

function write(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
  element.hidden = text === "";
}

function partOfTheRequest(className: string) {
  const element = document.createElement("div");
  element.className = className;
  return element;
}

function sentenceOfThePart(text: string) {
  return text.trim() === ""
    ? words.chat.part
    : (`${words.chat.part}: ${text}` as const);
}

export class ShownRequest {
  readonly element = partOfTheRequest("request");
  readonly answer = partOfTheRequest("answer");
  readonly #sentence = document.createElement("p");
  readonly #bar = document.createElement("progress");
  readonly #text = partOfTheRequest("text");
  readonly #buttons = partOfTheRequest("buttons");
  readonly #around: Around;
  readonly #buttonOf = actsInTheirOrder.map((act) => ({
    act,
    button: this.#makeAButton(act),
  }));
  #hasLeftForAnotherTab = false;
  #view: View | undefined;

  constructor({ sent }: Request, around: Around) {
    const written = partOfTheRequest("words");
    this.#around = around;
    written.textContent = sent.words;
    this.#bar.ariaHidden = "true";
    this.#buttons.append(...this.#buttonOf.map(({ button }) => button));
    this.answer.append(this.#bar, this.#sentence, this.#text, this.#buttons);
    if (sent.textOfThePart !== undefined) {
      const part = partOfTheRequest("part");
      part.textContent = sentenceOfThePart(sent.textOfThePart);
      this.element.append(part);
    }
    this.element.append(written, this.answer);
  }

  get isWaiting() {
    return this.#view?.standing.isWaiting === true;
  }

  show(request: Request, page: PageOfATab | undefined) {
    this.#view = {
      standing: standingOf(request),
      page,
      answeredAt: request.progress.answeredAt,
    };
    this.#draw(this.#view);
  }

  #draw(view: View) {
    const { standing, page } = view;
    const sentence = wasLoadedAfterTheAnswer(view)
      ? words.chat.changedAndLoaded
      : sentenceOf(standing, {
          address: page?.address,
          hasLeftForAnotherTab: this.#hasLeftForAnotherTab,
        });
    write(this.#sentence, sentence);
    this.#sentence.classList.toggle(
      "only-heard",
      standing.outcome.kind === "said",
    );
    this.#bar.hidden = !standing.isWaiting;
    write(this.#text, textOf(standing) ?? "");
    this.#offer(actsOf(view));
  }

  #offer(wanted: readonly ActOfTheChat[]) {
    this.#buttons.hidden = wanted.length === 0;
    for (const { act, button } of this.#buttonOf) {
      const isWanted = wanted.includes(act);
      if (!isWanted && button.matches(":focus")) this.#around.takeTheFocus();
      button.hidden = !isWanted;
    }
  }

  #makeAButton(act: ActOfTheChat) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "second";
    button.textContent = labels[act];
    button.addEventListener("click", () => {
      this.#around.press(act);
      this.#hasLeftForAnotherTab = leadsToAnotherTab.has(act);
      if (this.#view !== undefined) this.#draw(this.#view);
    });
    return button;
  }
}
