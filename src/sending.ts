import type { DraftOfThePage } from "pebble/src/draft-of-the-page";
import { didWhatWasAsked, endsTheRequest } from "pebble/src/ends-of-a-request";
import {
  actOf,
  isOfAnotherPage,
  offeredBy,
  sentenceOf,
  textOf,
} from "pebble/src/how-it-stands";
import type { Shown } from "pebble/src/how-it-stands";
import type { Bytes } from "pebble/src/numbers";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import type { Offer, Picked, Place, Talk } from "pebble/src/protocol";
import type { Seen } from "pebble/src/seen";
import { roomBeside } from "pebble/src/size-of-a-body";
import type { MessageOfAPage } from "pebble/src/standing";
import {
  isReplaced,
  standingAfter,
  tell,
  tellWithoutWaiting,
} from "pebble/src/telling-the-worker";
import type { Act, Face, TalkToShow, Tooltip } from "pebble/src/tooltip";
import { newUuid } from "pebble/src/uuid";
import type { WorkThatWasLeft } from "pebble/src/work-that-was-left";

export interface Spot {
  picked: Picked;
  place: Place;
  seen: (room: Bytes) => Seen;
}

type AnotherTab = "sign-in" | "connect";

type EndInThePage = "empty" | "stopped" | "replaced" | "pressed-in-the-chat";

const endedInThePage = new Set<string>([
  "empty",
  "replaced",
  "pressed-in-the-chat",
] satisfies EndInThePage[]);

function goesOutAgain({ outcome, accepts }: Shown) {
  return (
    accepts === undefined &&
    !endsTheRequest(outcome) &&
    !endedInThePage.has(outcome.kind)
  );
}

function wordsLeftOf(shown: Shown | undefined) {
  if (shown === undefined || didWhatWasAsked(shown.outcome)) return "";
  return shown.words;
}

export class Sending {
  readonly #tooltip: Tooltip;
  readonly #draft: DraftOfThePage;
  readonly #left: WorkThatWasLeft;
  #spot: Spot | undefined;
  #conversation = "";
  #shown: Shown | undefined;
  #isOpen = false;
  #isAtAnotherPart = false;
  #unsent: string | undefined;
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
    signIn: () => this.#leaveFor("sign-in"),
    connect: () => this.#leaveFor("connect"),
  } satisfies Record<Act, (written: string) => void>;

  constructor(tooltip: Tooltip, draft: DraftOfThePage, left: WorkThatWasLeft) {
    this.#tooltip = tooltip;
    this.#draft = draft;
    this.#left = left;
    tooltip.whenPressed((written) => this.#does[this.#act()](written));
    tooltip.offered.whenPressed({
      see: (address) => this.#tellFromThePage({ kind: "see", address }),
      accept: (offer) => this.#accept(offer),
    });
    void this.#follow({ kind: "look" });
    void left.look();
  }

  get howItStandsBeyondTheTalks() {
    if (this.#shown === undefined || this.#shown.talk !== undefined)
      return undefined;
    return this.#act() === "stop" ? "waiting" : "done";
  }

  get shown() {
    return this.#shown;
  }

  get conversation() {
    return this.#isOpen ? this.#conversation : undefined;
  }

  isWaitingIn(conversation: string) {
    return (
      this.#shown?.isWaiting === true &&
      this.#shown.talk?.conversation === conversation
    );
  }

  openAt(spot: Spot, conversation = newUuid()) {
    this.#makeRoom();
    if (!this.#isOpen) this.#tooltip.open(wordsLeftOf(this.#shown));
    this.#isOpen = true;
    this.#spot = spot;
    this.#conversation = conversation;
    this.show();
  }

  openTheTalk(spot: Spot, conversation: string) {
    this.openAt(spot, conversation);
    const shown = this.#left.takeUp(conversation);
    if (shown === undefined) return;
    const { written } = this.#tooltip;
    this.#unsent = written === "" ? undefined : written;
    this.#shown = shown;
    this.#tooltip.write(this.#wordsToShow());
    this.show();
    void this.#follow({ kind: "take-up", id: shown.id });
  }

  close() {
    this.#isOpen = false;
    this.#tooltip.close();
    if (this.#isInATalkThatGoesOn()) this.#leave();
    else if (this.#shown?.isWaiting !== true) this.#forget();
  }

  changeTheWords() {
    if (this.#shown === undefined) this.#stopFollowing();
    else this.#forget();
    this.show();
  }

  turnOff() {
    this.#stopFollowing();
  }

  show() {
    if (!this.#isOpen) return;
    const shown = this.#shown;
    this.#tooltip.show({
      sentence: this.#sentence(),
      act: this.#act(),
      isWaiting: shown?.isWaiting === true,
      text: shown && textOf(shown),
      at: shown?.id,
      offered: shown && offeredBy(shown),
    } satisfies Face);
    this.#tooltip.showTheTalk(this.#talkToShow());
    if (shown !== undefined && endsTheRequest(shown.outcome))
      tellWithoutWaiting({ kind: "forget" });
  }

  #talkToShow() {
    const talk = this.#draft.kept?.talks.find(
      (each) => each.conversation === this.#conversation && !each.settled,
    );
    const turns = (talk?.turns ?? []).map(({ id, words, text, by }) => ({
      words,
      by,
      text: id === this.#shown?.id ? undefined : text,
    }));
    return { turns, canBeSettled: talk !== undefined } satisfies TalkToShow;
  }

  #wordsToShow() {
    return this.#unsent ?? wordsLeftOf(this.#shown);
  }

  #isInATalkThatGoesOn() {
    return this.#shown?.isWaiting === true && this.#shown.talk !== undefined;
  }

  #makeRoom() {
    if (this.#isInATalkThatGoesOn()) this.#leave();
    else if (this.#isOpen && this.#shown?.isWaiting === true)
      this.#isAtAnotherPart = true;
    else if (this.#isOpen) this.#forget();
  }

  #act() {
    if (this.#shown === undefined) return "send";
    const { isWaiting } = this.#shown;
    const act = actOf(this.#shown);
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

  #showOfThePage(kind: EndInThePage, written: string) {
    this.#stopFollowing();
    this.#shown = {
      outcome: { kind },
      isWaiting: false,
      words: written,
      page: location.href,
    };
    this.show();
  }

  #send(written: string) {
    const isSameRequest =
      this.#shown !== undefined &&
      goesOutAgain(this.#shown) &&
      this.#unsent === undefined &&
      !this.#isAtAnotherPart;
    if (!isSameRequest && written.trim() === "") {
      this.#showOfThePage("empty", written);
      this.#tooltip.focus();
      return;
    }
    if (this.#spot === undefined) return;
    this.#isAtAnotherPart = false;
    this.#unsent = undefined;
    this.#hasLeftForAnotherTab = false;
    this.#shown = {
      outcome: { kind: "sending" },
      isWaiting: true,
      words: written,
      page: this.#spot.picked.page,
      talk: isSameRequest ? this.#shown?.talk : undefined,
    };
    this.show();
    if (isSameRequest) void this.#follow({ kind: "go-on" });
    else void this.#sendAbout(this.#spot, written);
  }

  async #sendAbout({ picked, place, seen }: Spot, written: string) {
    const talk = {
      conversation: this.#conversation,
      place,
    } satisfies Talk;
    const turn = {};
    this.#turn = turn;
    const keepsADraft = this.#draft.keepsADraft ?? (await this.#draft.known());
    if (this.#turn !== turn || this.#shown === undefined) return;
    const message = { kind: "send", words: written, picked } as const;
    if (!keepsADraft) {
      await this.#follow(message);
      return;
    }
    this.#shown = { ...this.#shown, talk };
    const answered = this.#follow({
      ...message,
      talk,
      seen: { ...seen(roomBeside({ picked, written, talk })) },
    });
    if (!this.#isOpen || this.#isAtAnotherPart) this.#leave();
    await answered;
  }

  #accept(offer: Offer) {
    const at = this.#shown?.id;
    if (this.#shown === undefined || at === undefined) return;
    this.#stopFollowing();
    this.#hasLeftForAnotherTab = false;
    this.#shown = {
      outcome: { kind: "sending" },
      isWaiting: true,
      words: this.#tooltip.written,
      page: this.#shown.page,
      talk: this.#shown.talk,
      accepts: offer,
    };
    this.show();
    void this.#follow({ kind: "press", at, offer: offer.id });
  }

  #tellFromThePage(message: MessageOfAPage) {
    tell(message).catch(() => {
      if (isReplaced()) this.#showOfThePage("replaced", this.#tooltip.written);
    });
  }

  #leaveFor(place: AnotherTab) {
    this.#tellFromThePage({ kind: place });
    if (this.#shown?.isWaiting !== true) this.#hasLeftForAnotherTab = true;
    this.show();
  }

  async #follow(message: MessageOfAPage) {
    const turn = {};
    this.#turn = turn;
    const before = this.#shown;
    const now = await standingAfter(message).catch(() => before);
    if (this.#turn !== turn) return;
    if (isReplaced()) {
      this.#showOfThePage("replaced", before?.words ?? "");
      return;
    }
    if (message.kind === "press" && now === undefined)
      this.#showOfThePage("pressed-in-the-chat", before?.words ?? "");
    else this.#receive(now);
  }

  #receive(answered: Shown | undefined) {
    const written = this.#shown?.words ?? "";
    const now =
      answered?.accepts === undefined
        ? answered
        : { ...answered, words: written };
    this.#shown = now;
    if (now?.isWaiting === true)
      this.#question = setTimeout(
        () => void this.#follow({ kind: "go-on" }),
        pauseBeforeAQuestion,
      );
    if (this.#isOpen && now !== undefined)
      this.#tooltip.write(this.#wordsToShow());
    this.show();
  }

  #stopFollowing() {
    clearTimeout(this.#question);
    this.#turn = {};
  }

  #empty() {
    this.#stopFollowing();
    this.#shown = undefined;
    this.#isAtAnotherPart = false;
    this.#unsent = undefined;
    this.#hasLeftForAnotherTab = false;
  }

  #leave() {
    if (this.#shown === undefined) return;
    this.#left.leave(this.#shown);
    this.#tooltip.write(this.#unsent ?? "");
    this.#empty();
    void this.#left.look();
  }

  #forget() {
    if (this.#shown === undefined) return;
    this.#empty();
    tellWithoutWaiting({ kind: "forget" });
  }
}
