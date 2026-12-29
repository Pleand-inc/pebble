import type { Tool } from "pebble/src/bar";
import { changesThatWait } from "pebble/src/draft";
import type { Draft } from "pebble/src/draft";
import { DraftOfThePage } from "pebble/src/draft-of-the-page";
import { Drawing } from "pebble/src/drawing";
import { listenToThePage } from "pebble/src/events-of-the-page";
import { framesOfAPage } from "pebble/src/frames";
import type { ActOfTheHint } from "pebble/src/hint";
import { Layer } from "pebble/src/layer";
import { sentenceOfWhatWasLeftOut } from "pebble/src/list-of-changes";
import { takeTheMarkOff } from "pebble/src/mark-of-the-tab";
import { howMany } from "pebble/src/numbers";
import type { Bytes } from "pebble/src/numbers";
import { pickedPart } from "pebble/src/part-of-a-page";
import { placeIn } from "pebble/src/place-of-a-press";
import type { Pressed } from "pebble/src/place-of-a-press";
import type { Offer, Place } from "pebble/src/protocol";
import { seenAt, seenOfThePage } from "pebble/src/seen";
import type { PageToRead } from "pebble/src/seen";
import { Sending } from "pebble/src/sending";
import type { Spot } from "pebble/src/sending";
import {
  partOfATalk,
  pinsOf,
  talksOnThePage,
} from "pebble/src/talks-on-the-page";
import type { TalkOnThePage } from "pebble/src/talks-on-the-page";
import { isReplaced, tellWithoutWaiting } from "pebble/src/telling-the-worker";
import {
  nothingToTell,
  toldOf,
  toldWhenReplaced,
} from "pebble/src/what-the-hint-tells";
import { words } from "pebble/src/words";
import { WorkThatWasLeft } from "pebble/src/work-that-was-left";

function partWithTheFocus() {
  const focused = document.activeElement;
  if (focused === null || focused === document.body) return undefined;
  return focused.matches(framesOfAPage) ? undefined : focused;
}

export class Pebble {
  readonly #layer = new Layer();
  readonly #drawing = new Drawing(this.#layer.element);
  readonly #draft = new DraftOfThePage(() => this.#takeTheDraft());
  readonly #left = new WorkThatWasLeft();
  readonly #sending = new Sending(this.#layer.tooltip, this.#draft, this.#left);
  readonly #listening = new AbortController();
  #isPointing: boolean;
  #pointed = partWithTheFocus();
  #picked: Element | undefined;
  #focusedBefore: Element | null = null;
  #nextDrawing = 0;
  #talks: TalkOnThePage[] = [];
  #hasToldOfWhatWasLeftOut = false;

  readonly #does = {
    point: () => {
      this.#isPointing = !this.#isPointing;
    },
    chat: () => tellWithoutWaiting({ kind: "open-the-chat" }),
    firstPage: () => this.#drawing.show(false),
    takeBack: () => void this.#draft.takeBack(),
    list: () => {
      if (this.#layer.list.isOpen) this.#closeTheList();
      else this.#layer.list.open();
    },
  } satisfies Record<Tool, () => void>;

  readonly #doesAtTheHint = {
    reload: () => location.reload(),
    signIn: () => this.#signIn(),
    connect: () => tellWithoutWaiting({ kind: "connect" }),
    askAgain: () => void this.#draft.ask(),
    open: () => this.#openWhatCame(),
    allow: () => void this.#draft.allow(),
    decline: () => this.#draft.decline(),
  } satisfies Record<ActOfTheHint, () => void>;

  constructor(isPointing: boolean, kept?: Draft) {
    this.#isPointing = isPointing;
    this.#layer.bar.whenPressed((tool) => this.#use(tool));
    this.#layer.hint.whenPressed((act) => this.#doesAtTheHint[act]());
    this.#layer.pins.whenPressed((id) => this.#openTheTalk(id));
    this.#layer.tooltip.whenSettled(() => void this.#settle());
    this.#layer.list.whenPressed({
      accept: (offer) => void this.#left.press(offer),
      act: (act, { outcome }) => {
        if (act === "signIn" && outcome.kind === "signed-out")
          tellWithoutWaiting({ kind: "sign-in-at", address: outcome.signIn });
        else this.#doesAtTheHint[act]();
      },
      close: () => this.#closeTheList(),
    });
    listenToThePage(
      this.#layer,
      {
        isPointing: () => this.#isPointing,
        point: (part) => this.#point(part),
        pick: (press) => this.#pick(press),
        goBack: () => this.#goBack(),
        changeTheWords: () => this.#sending.changeTheWords(),
      },
      this.#listening.signal,
    );
    this.#draft.begin(kept);
    void this.#draft.turnOn();
    void this.#draft.ask();
    this.#draw();
  }

  static turnOn() {
    globalThis.pebble = new Pebble(true);
  }

  static stayOnWith(kept: Draft | undefined) {
    globalThis.pebble = new Pebble(false, kept);
  }

  turnOff() {
    this.#endThePick();
    this.#sending.turnOff();
    this.#left.end();
    this.#draft.end();
    this.#drawing.end();
    cancelAnimationFrame(this.#nextDrawing);
    this.#listening.abort();
    this.#layer.element.remove();
    takeTheMarkOff();
    tellWithoutWaiting({ kind: "turned-off" });
    globalThis.pebble = undefined;
  }

  lookAgain() {
    void this.#left.look();
    void this.#draft.ask();
  }

  seenOfThePage(room: Bytes) {
    return seenOfThePage(this.#pageToRead(), room);
  }

  #pageToRead() {
    const drawing = this.#drawing;
    return {
      original: drawing.original,
      originalText: (node) => drawing.originalText(node),
      originalAddress: (image) => drawing.originalAddress(image),
      ofPebble: this.#layer.element,
    } satisfies PageToRead;
  }

  #takeTheDraft() {
    this.#drawing.draw(this.#draft.kept);
    this.#hasToldOfWhatWasLeftOut = false;
    this.#sending.show();
  }

  #use(tool: Tool) {
    const showsTheFirstPage = !this.#drawing.isDrawn;
    this.#clearTheHint();
    if (showsTheFirstPage) this.#drawing.show(true);
    if (!showsTheFirstPage || tool !== "firstPage") this.#does[tool]();
  }

  #clearTheHint() {
    this.#draft.notice = undefined;
    this.#hasToldOfWhatWasLeftOut = true;
  }

  #closeTheList() {
    this.#layer.list.close();
    this.#left.forgetThePresses();
    this.#layer.bar.focusOn("list");
  }

  #signIn() {
    const { notice } = this.#draft;
    if (notice?.kind !== "why-not" || notice.whyNot.kind !== "signed-out")
      return;
    tellWithoutWaiting({ kind: "sign-in-at", address: notice.whyNot.signIn });
  }

  #point(part: Element | undefined) {
    if (part === this.#pointed) return;
    this.#pointed = part;
    const isToStandAgain =
      this.#isPointing &&
      part !== undefined &&
      this.#picked === undefined &&
      !this.#layer.hasTheFocus();
    if (isToStandAgain) this.#layer.standAboveThePage(part);
  }

  #spotAt(part: Element, place: Place) {
    return {
      picked: pickedPart(part, this.#drawing.original, this.#layer.element),
      place,
      seen: (room) => seenAt(part, this.#pageToRead(), room),
    } satisfies Spot;
  }

  #pick(press: Pressed | undefined) {
    const part = this.#pointed;
    if (part === undefined || !this.#isPointing) return false;
    if (this.#picked !== part) {
      const place = placeIn(part, this.#drawing.original, press);
      this.#stepTo(part);
      this.#sending.openAt(this.#spotAt(part, place));
    }
    this.#standAtThePick();
    return true;
  }

  #stepTo(part: Element) {
    if (this.#picked === undefined)
      this.#focusedBefore = document.activeElement;
    this.#clearTheHint();
    this.#picked = part;
  }

  #standAtThePick() {
    this.#layer.standAboveThePage(this.#picked);
    this.#layer.tooltip.focus();
  }

  #openTheTalk(conversation: string) {
    const talk = this.#talks.find((each) => each.conversation === conversation);
    const found = talk && partOfATalk(talk, this.#drawing);
    if (talk === undefined || found === undefined) return;
    this.#stepTo(found.around);
    if (this.#sending.conversation !== conversation)
      this.#sending.openTheTalk(
        this.#spotAt(found.part, talk.place),
        conversation,
      );
    this.#standAtThePick();
  }

  #talkWithSomethingNew() {
    return this.#talks.find(
      (each) =>
        each.left?.isWaiting === false &&
        partOfATalk(each, this.#drawing) !== undefined,
    );
  }

  #openWhatCame() {
    const talk = this.#talkWithSomethingNew();
    if (talk !== undefined) this.#openTheTalk(talk.conversation);
  }

  async #settle() {
    const { conversation } = this.#sending;
    if (conversation === undefined) return;
    this.#draft.notice = undefined;
    const isSettled = await this.#draft.settle(conversation);
    if (isSettled && this.#sending.conversation === conversation)
      this.#endThePick();
  }

  #goBack() {
    if (this.#picked !== undefined) this.#endThePick();
    else if (this.#layer.list.isOpen) this.#closeTheList();
    else if (this.#isPointing) this.#isPointing = false;
    else return false;
    return true;
  }

  #endThePick() {
    if (this.#picked === undefined) return;
    const pointed = this.#pointed;
    this.#picked = undefined;
    if (
      this.#focusedBefore instanceof HTMLElement ||
      this.#focusedBefore instanceof SVGElement
    )
      this.#focusedBefore.focus({ preventScroll: true });
    this.#sending.close();
    this.#pointed = pointed;
  }

  #whatToTell() {
    if (isReplaced()) return toldWhenReplaced;
    if (this.#draft.notice !== undefined) return toldOf(this.#draft.notice);
    if (this.#talkWithSomethingNew() !== undefined)
      return { sentence: words.hints.cameAtAPin, acts: ["open"] } as const;
    if (this.#picked !== undefined) return nothingToTell;
    if (this.#draft.isToAskForTheAccess)
      return {
        sentence: words.hints.allowing,
        acts: ["allow", "decline"],
      } as const;
    const standing = this.#sending.howItStandsBeyondTheTalks;
    if (standing !== undefined) return { sentence: words.hints[standing] };
    const { leftOut } = this.#drawing;
    if (leftOut !== howMany.of(0) && !this.#hasToldOfWhatWasLeftOut)
      return { sentence: sentenceOfWhatWasLeftOut(leftOut) };
    return this.#isPointing
      ? { sentence: words.hints.pointing }
      : nothingToTell;
  }

  #toolsFor(kept: Draft | undefined) {
    const isAtWork = kept?.merge?.state === "working";
    const waits = kept !== undefined && changesThatWait(kept).length > 0;
    return [
      "point",
      "chat",
      ...(waits ? (["firstPage"] as const) : []),
      ...(waits && !isAtWork ? (["takeBack"] as const) : []),
      ...(waits || kept?.merge !== undefined ? (["list"] as const) : []),
    ] satisfies Tool[];
  }

  #drawTheBar() {
    const { bar, list } = this.#layer;
    const { kept } = this.#draft;
    const tools = this.#toolsFor(kept);
    if (!tools.includes("firstPage") && !this.#drawing.isDrawn)
      this.#drawing.show(true);
    if (list.isOpen && !tools.includes("list")) this.#closeTheList();
    if (list.isOpen && kept !== undefined)
      list.show({
        draft: kept,
        leftOut: this.#drawing.leftOut,
        pressOf: (offer: Offer) => this.#left.pressOf(offer),
      });
    bar.show({
      tools,
      on: [
        ...(this.#isPointing ? (["point"] as const) : []),
        ...(this.#drawing.isDrawn ? [] : (["firstPage"] as const)),
        ...(list.isOpen ? (["list"] as const) : []),
      ],
      waiting: howMany.of(
        kept === undefined ? 0 : changesThatWait(kept).length,
      ),
    });
  }

  #drawThePins() {
    this.#talks = talksOnThePage(
      this.#draft.kept,
      this.#left,
      this.#sending.shown,
    );
    this.#layer.pins.show(
      this.#drawing.isDrawn
        ? pinsOf(this.#talks, this.#drawing, (conversation) =>
            this.#sending.isWaitingIn(conversation),
          )
        : [],
    );
  }

  #drawTheLayer() {
    const part = this.#picked ?? (this.#isPointing ? this.#pointed : undefined);
    if (!this.#layer.standsFor(part)) {
      this.#layer.standAboveThePage(part);
      if (this.#picked !== undefined) this.#layer.tooltip.focus();
    }
    this.#layer.draw(
      this.#isPointing ? this.#pointed : undefined,
      this.#picked,
    );
    this.#layer.coverTheFrames(this.#isPointing);
    this.#drawTheBar();
    this.#drawThePins();
    this.#layer.hint.show(this.#whatToTell());
  }

  readonly #draw = () => {
    this.#drawing.keepInTheFrame();
    if (document.body !== null) this.#drawTheLayer();
    this.#nextDrawing = requestAnimationFrame(this.#draw);
  };
}
