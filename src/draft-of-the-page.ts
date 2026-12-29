import { plain } from "code-checks/values/kind";
import { changesThatWait } from "pebble/src/draft";
import type { Draft } from "pebble/src/draft";
import { markTheTab } from "pebble/src/mark-of-the-tab";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import type {
  DraftOfAnAddress,
  NewsForAPage,
  WhyNot,
} from "pebble/src/standing";
import {
  askForTheAccess,
  draftAfter,
  tellWithoutWaiting,
} from "pebble/src/telling-the-worker";

export type Notice =
  | { kind: "took-back"; words: string }
  | { kind: "took-nothing-back" }
  | { kind: "why-not"; whyNot: WhyNot; isOfTheQuestion: boolean };

const mayEndWhileThePersonIsAway = new Set<WhyNot["kind"]>([
  "signed-out",
  "no-access",
  "unreachable",
  "late",
]);

export class DraftOfThePage {
  readonly #whenNew: () => void;
  readonly #listening = new AbortController();
  #question: Promise<void> | undefined;
  #nextQuestion: ReturnType<typeof setTimeout> | undefined;
  #server = {};
  #isTakingBack = false;
  kept: Draft | undefined;
  keepsADraft: boolean | undefined;
  isToAskForTheAccess = false;
  notice: Notice | undefined;

  constructor(whenNew: () => void) {
    this.#whenNew = whenNew;
    chrome.runtime.onMessage.addListener(this.#hear);
    document.addEventListener(
      "visibilitychange",
      () => this.#lookAgainWhenThePersonIsBack(),
      { signal: this.#listening.signal },
    );
  }

  begin(kept: Draft | undefined) {
    if (kept !== undefined) this.#take({ kept, keepsADraft: true });
  }

  async turnOn() {
    this.#take((await draftAfter({ kind: "turned-on" })) ?? {});
  }

  end() {
    this.#listening.abort();
    this.#server = {};
    clearTimeout(this.#nextQuestion);
    if (chrome.runtime.id !== undefined)
      chrome.runtime.onMessage.removeListener(this.#hear);
  }

  ask() {
    this.#question ??= this.#askNow().finally(() => {
      this.#question = undefined;
    });
    return this.#question;
  }

  async known() {
    await this.#question;
    if (this.keepsADraft === undefined) await this.ask();
    return this.keepsADraft === true;
  }

  async takeBack() {
    const newest = this.kept && changesThatWait(this.kept).at(-1);
    if (newest === undefined || this.#isTakingBack) return;
    const { id, words } = newest;
    this.#isTakingBack = true;
    const news = await this.#takeAfter({ kind: "undo", change: id });
    this.#isTakingBack = false;
    if (news?.kept === undefined || news.whyNot !== undefined) return;
    const isStillThere = changesThatWait(news.kept).some(
      (each) => each.id === id,
    );
    this.notice = isStillThere
      ? { kind: "took-nothing-back" }
      : { kind: "took-back", words };
  }

  async settle(conversation: string) {
    const news = await this.#takeAfter({ kind: "settle", conversation });
    return news !== undefined && news.whyNot === undefined;
  }

  async allow() {
    this.isToAskForTheAccess = false;
    if ((await askForTheAccess()) === true) markTheTab();
  }

  decline() {
    this.isToAskForTheAccess = false;
    tellWithoutWaiting({ kind: "decline" });
  }

  async #askNow() {
    const server = this.#server;
    const news = await draftAfter({ kind: "ask-for-the-draft" });
    if (this.#server !== server) return;
    this.#take(news ?? {});
    if (news === undefined) return;
    if (news.whyNot !== undefined)
      this.#tellWhyNot(news.whyNot, { isOfTheQuestion: true });
    else if (this.notice?.kind === "why-not") this.notice = undefined;
  }

  async #takeAfter(message: Parameters<typeof draftAfter>[0]) {
    const server = this.#server;
    const news = await draftAfter(message);
    if (this.#server !== server || news === undefined) return undefined;
    this.#take(news);
    if (news.whyNot !== undefined)
      this.#tellWhyNot(news.whyNot, { isOfTheQuestion: false });
    return news;
  }

  #tellWhyNot(
    whyNot: WhyNot,
    {
      isOfTheQuestion,
    }: Pick<Extract<Notice, { kind: "why-not" }>, "isOfTheQuestion">,
  ) {
    this.notice = { kind: "why-not", whyNot, isOfTheQuestion };
  }

  #take(news: DraftOfAnAddress) {
    const { kept, keepsADraft, hasAccess, isToAskForTheAccess } = news;
    if (hasAccess === true) markTheTab();
    if (isToAskForTheAccess !== undefined && keepsADraft === true)
      this.isToAskForTheAccess = isToAskForTheAccess;
    if (keepsADraft !== undefined) this.keepsADraft = keepsADraft;
    if (kept !== undefined && !this.#isOlder(kept)) {
      this.kept = kept;
      this.#whenNew();
    }
    this.#followTheWork();
  }

  #isOlder({ revision }: Draft) {
    return (
      this.kept !== undefined && plain(revision) < plain(this.kept.revision)
    );
  }

  #followTheWork() {
    clearTimeout(this.#nextQuestion);
    if (this.kept?.merge?.state === "working")
      this.#nextQuestion = setTimeout(
        () => void this.ask(),
        pauseBeforeAQuestion,
      );
  }

  #lookAgainWhenThePersonIsBack() {
    if (document.hidden || this.notice?.kind !== "why-not") return;
    if (mayEndWhileThePersonIsAway.has(this.notice.whyNot.kind))
      void this.ask();
  }

  #beginWithAnotherServer() {
    this.#server = {};
    this.#question = undefined;
    this.kept = undefined;
    this.keepsADraft = undefined;
    this.isToAskForTheAccess = false;
    this.notice = undefined;
    this.#whenNew();
    void this.ask();
  }

  readonly #hear = (news: NewsForAPage) => {
    if (news.kind === "another-server") {
      this.#beginWithAnotherServer();
      return;
    }
    if (news.origin !== location.origin) return;
    if (news.kind === "asked") {
      this.isToAskForTheAccess = false;
      if (news.hasAccess) markTheTab();
      return;
    }
    this.#take(news.news);
    if (news.news.whyNot !== undefined)
      this.#tellWhyNot(news.news.whyNot, { isOfTheQuestion: true });
  };
}
