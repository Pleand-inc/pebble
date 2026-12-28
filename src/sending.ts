import { didWhatWasAsked, endsTheRequest } from "pebble/src/ends-of-a-request";
import {
  acts,
  isOfAnotherPage,
  sentenceOf,
  textOf,
} from "pebble/src/how-it-stands";
import type { Shown } from "pebble/src/how-it-stands";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import type { Picked } from "pebble/src/protocol";
import type { MessageOfAPage, Standing } from "pebble/src/standing";
import type { Act, Face, Tooltip } from "pebble/src/tooltip";
import { words } from "pebble/src/words";

type AnotherTab = "sign-in" | "connect";

type EndInThePage = "empty" | "stopped" | "replaced";

const endedInThePage = new Set<string>([
  "empty",
  "replaced",
] satisfies EndInThePage[]);

function goesOutAgain({ outcome }: Shown) {
  return !endsTheRequest(outcome) && !endedInThePage.has(outcome.kind);
}

function wordsLeftOf(shown: Shown | undefined) {
  if (shown === undefined || didWhatWasAsked(shown.outcome)) return "";
  return shown.words;
}

async function tell(message: MessageOfAPage) {
  return (
    (await chrome.runtime.sendMessage<MessageOfAPage, Standing | null>(
      message,
    )) ?? undefined
  );
}

function isReplaced() {
  return chrome.runtime.id === undefined;
}

export class Sending {
  readonly #tooltip: Tooltip;
  #picked: Picked | undefined;
  #shown: Shown | undefined;
  #isOpen = false;
  #isAtAnotherPart = false;
  #hasLeftForAnotherTab = false;
  #turn = {};
  #question: ReturnType<typeof setTimeout> | undefined;

  readonly #does = {
    send: (written) => this.#send(written),
    stop: (written) => {
      this.#forget();
      this.#showOfThePage("stopped", written);
    },
    reload: () => location.reload(),
    signIn: (written) => this.#leaveFor("sign-in", written),
    connect: (written) => this.#leaveFor("connect", written),
  } satisfies Record<Act, (written: string) => void>;

  constructor(tooltip: Tooltip) {
    this.#tooltip = tooltip;
    tooltip.whenPressed((written) => this.#does[this.#act()](written));
    void this.#follow({ kind: "look" });
  }

  get hint() {
    if (this.#shown === undefined) return words.hints.pointing;
    if (this.#shown.outcome.kind === "replaced")
      return words.sentences.replaced;
    return this.#act() === "stop" ? words.hints.waiting : words.hints.done;
  }

  openAt(picked: Picked) {
    if (!this.#isOpen) this.#tooltip.open(wordsLeftOf(this.#shown));
    else if (this.#shown?.isWaiting === true) this.#isAtAnotherPart = true;
    else this.#forget();
    this.#isOpen = true;
    this.#picked = picked;
    this.#show();
  }

  close() {
    this.#isOpen = false;
    this.#tooltip.close();
    if (this.#shown?.isWaiting !== true) this.#forget();
  }

  changeTheWords() {
    if (this.#shown === undefined) this.#stopFollowing();
    else this.#forget();
    this.#show();
  }

  openTheChat() {
    tell({ kind: "open-the-chat" }).catch(() => {
      if (isReplaced()) this.#showOfThePage("replaced", "");
    });
  }

  turnOff() {
    this.#stopFollowing();
  }

  #act() {
    if (this.#shown === undefined) return "send";
    const { isWaiting } = this.#shown;
    const act = acts[this.#shown.outcome.kind];
    if (isWaiting) return act === "send" ? "stop" : act;
    return this.#hasLeftForAnotherTab ||
      isOfAnotherPage(this.#shown, location.href)
      ? "send"
      : act;
  }

  #sentence() {
    if (this.#shown === undefined) return "";
    return sentenceOf(this.#shown, {
      address: location.href,
      hasLeftForAnotherTab: this.#hasLeftForAnotherTab,
    });
  }

  #show() {
    if (!this.#isOpen) return;
    const shown = this.#shown;
    this.#tooltip.show({
      sentence: this.#sentence(),
      act: this.#act(),
      isWaiting: shown?.isWaiting === true,
      text: shown && textOf(shown),
    } satisfies Face);
    if (shown !== undefined && endsTheRequest(shown.outcome))
      this.#tellToForget();
  }

  #showOfThePage(kind: EndInThePage, written: string) {
    this.#stopFollowing();
    this.#shown = {
      outcome: { kind },
      isWaiting: false,
      words: written,
      page: location.href,
    };
    this.#show();
  }

  #send(written: string) {
    const isSameRequest =
      this.#shown !== undefined &&
      goesOutAgain(this.#shown) &&
      !this.#isAtAnotherPart;
    if (!isSameRequest && written.trim() === "") {
      this.#showOfThePage("empty", written);
      this.#tooltip.focus();
      return;
    }
    if (this.#picked === undefined) return;
    this.#isAtAnotherPart = false;
    this.#hasLeftForAnotherTab = false;
    this.#shown = {
      outcome: { kind: "sending" },
      isWaiting: true,
      words: written,
      page: this.#picked.page,
    };
    this.#show();
    void this.#follow(
      isSameRequest
        ? { kind: "go-on" }
        : { kind: "send", words: written, picked: this.#picked },
    );
  }

  #leaveFor(place: AnotherTab, written: string) {
    tell({ kind: place }).catch(() => {
      if (isReplaced()) this.#showOfThePage("replaced", written);
    });
    if (this.#shown?.isWaiting !== true) this.#hasLeftForAnotherTab = true;
    this.#show();
  }

  async #follow(message: MessageOfAPage) {
    const turn = {};
    this.#turn = turn;
    const before = this.#shown;
    const now = await tell(message).catch(() => before);
    if (this.#turn !== turn) return;
    if (isReplaced()) {
      this.#showOfThePage("replaced", before?.words ?? "");
      return;
    }
    this.#receive(now);
  }

  #receive(now: Shown | undefined) {
    this.#shown = now;
    if (now?.isWaiting === true)
      this.#question = setTimeout(
        () => void this.#follow({ kind: "go-on" }),
        pauseBeforeAQuestion,
      );
    if (this.#isOpen && now !== undefined)
      this.#tooltip.write(wordsLeftOf(now));
    this.#show();
  }

  #stopFollowing() {
    clearTimeout(this.#question);
    this.#turn = {};
  }

  #forget() {
    if (this.#shown === undefined) return;
    this.#stopFollowing();
    this.#shown = undefined;
    this.#isAtAnotherPart = false;
    this.#hasLeftForAnotherTab = false;
    this.#tellToForget();
  }

  #tellToForget() {
    tell({ kind: "forget" }).catch(() => undefined);
  }
}
