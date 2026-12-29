import { endsTheRequest } from "pebble/src/ends-of-a-request";
import type { Shown } from "pebble/src/how-it-stands";
import { pauseBeforeAQuestion } from "pebble/src/pace";
import type { Offer } from "pebble/src/protocol";
import type { Standing } from "pebble/src/standing";
import { standingAfter, workThatWasLeft } from "pebble/src/telling-the-worker";

function keyOf({ talk, accepts }: Shown) {
  return talk === undefined
    ? (`press ${accepts?.id ?? ""}` as const)
    : (`talk ${talk.conversation}` as const);
}

export class WorkThatWasLeft {
  readonly #work = new Map<string, Shown>();
  readonly #questions = new Map<string, ReturnType<typeof setTimeout>>();
  #hasEnded = false;

  end() {
    this.#hasEnded = true;
    for (const question of this.#questions.values()) clearTimeout(question);
  }

  async look() {
    for (const standing of (await workThatWasLeft()) ?? [])
      this.#take(standing);
  }

  leave(shown: Shown) {
    this.#work.set(keyOf(shown), shown);
  }

  of(conversation: string) {
    return this.#work.get(`talk ${conversation}`);
  }

  get talks() {
    return [...this.#work.values()].flatMap((shown) =>
      shown.talk === undefined ? [] : [{ shown, talk: shown.talk }],
    );
  }

  takeUp(conversation: string) {
    const shown = this.of(conversation);
    if (shown?.id === undefined) return undefined;
    clearTimeout(this.#questions.get(shown.id));
    this.#work.delete(keyOf(shown));
    return { ...shown, id: shown.id };
  }

  pressOf({ id }: Offer) {
    return this.#work.get(`press ${id}`);
  }

  forgetThePresses() {
    for (const [key, { talk, outcome }] of this.#work)
      if (talk === undefined && endsTheRequest(outcome)) this.#work.delete(key);
  }

  async press(offer: Offer) {
    const pressed = {
      outcome: { kind: "sending" },
      isWaiting: true,
      words: "",
      page: location.href,
      accepts: offer,
    } satisfies Shown;
    this.leave(pressed);
    const standing = await standingAfter({
      kind: "press-in-the-list",
      offer: offer.id,
    }).catch(() => undefined);
    if (standing === undefined) this.#work.delete(keyOf(pressed));
    else this.#take(standing);
  }

  #take(standing: Standing) {
    if (this.#hasEnded) return;
    this.leave(standing);
    clearTimeout(this.#questions.get(standing.id));
    if (standing.isWaiting)
      this.#questions.set(
        standing.id,
        setTimeout(() => void this.#follow(standing), pauseBeforeAQuestion),
      );
  }

  async #follow(standing: Standing) {
    const now = await standingAfter({ kind: "follow", id: standing.id }).catch(
      () => standing,
    );
    const isStillLeft = this.#work.get(keyOf(standing))?.id === standing.id;
    if (now !== undefined && isStillLeft) this.#take(now);
  }
}
