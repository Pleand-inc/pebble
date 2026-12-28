import { endsTheRequest } from "pebble/src/ends-of-a-request";
import type { Picked } from "pebble/src/protocol";
import type { Message, Outcome, Standing } from "pebble/src/standing";
import type { Act, Face, Tooltip } from "pebble/src/tooltip";
import { words } from "pebble/src/words";

const pauseBeforeAQuestion = 2_000;

type AnotherTab = "sign-in" | "connect";

type KindOfThePage = "empty" | "stopped" | "replaced";

type Kind = Outcome["kind"] | KindOfThePage;

interface Shown extends Omit<Standing, "outcome"> {
  outcome: Outcome | { kind: KindOfThePage };
}

const acts = {
  empty: "send",
  sending: "stop",
  working: "stop",
  said: "send",
  changed: "reload",
  "signed-out": "signIn",
  "not-allowed": "send",
  failed: "send",
  unreachable: "send",
  unreadable: "send",
  "no-server": "connect",
  "no-access": "connect",
  disconnected: "send",
  stopped: "send",
  replaced: "reload",
} as const satisfies Record<Kind, Act>;

const endedInThePage = new Set<Kind>(["empty", "stopped", "replaced"]);

const didWhatWasAsked = new Set<Kind>(["said", "changed"]);

const gotNoAnswer = new Set<Kind>(["unreachable", "unreadable"]);

function goesOutAgain({ outcome }: Shown) {
  return !endsTheRequest(outcome) && !endedInThePage.has(outcome.kind);
}

function withoutItsFragment(address: string) {
  const [page] = address.split("#");
  return page;
}

function isOfAnotherPage({ outcome, page }: Shown) {
  return (
    outcome.kind === "changed" &&
    withoutItsFragment(page) !== withoutItsFragment(location.href)
  );
}

function sentenceOf(shown: Shown) {
  const { kind } = shown.outcome;
  if (shown.isWaiting && gotNoAnswer.has(kind)) return words.sentences.askingOn;
  return isOfAnotherPage(shown)
    ? words.sentences.changedElsewhere
    : words.sentences[kind];
}

function wordsLeftOf(shown: Shown | undefined) {
  if (shown === undefined || didWhatWasAsked.has(shown.outcome.kind)) return "";
  return shown.words;
}

async function tell(message: Message) {
  return (
    (await chrome.runtime.sendMessage<Message, Standing | null>(message)) ??
    undefined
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

  turnOff() {
    this.#stopFollowing();
  }

  #act() {
    if (this.#shown === undefined) return "send";
    const { isWaiting } = this.#shown;
    const act = acts[this.#shown.outcome.kind];
    if (isWaiting) return act === "send" ? "stop" : act;
    return this.#hasLeftForAnotherTab || isOfAnotherPage(this.#shown)
      ? "send"
      : act;
  }

  #show() {
    if (!this.#isOpen) return;
    const shown = this.#shown;
    const text =
      shown !== undefined && "text" in shown.outcome
        ? shown.outcome.text
        : undefined;
    this.#tooltip.show({
      sentence: shown === undefined ? "" : sentenceOf(shown),
      act: this.#act(),
      isWaiting: shown?.isWaiting === true,
      text,
    } satisfies Face);
    if (shown !== undefined && endsTheRequest(shown.outcome))
      this.#tellToForget();
  }

  #showOfThePage(kind: KindOfThePage, written: string) {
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

  async #follow(message: Message) {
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
