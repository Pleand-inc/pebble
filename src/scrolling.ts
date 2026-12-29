const room = 16;

function placeIn(log: HTMLElement, element: HTMLElement) {
  const window = log.getBoundingClientRect();
  const { top, height } = element.getBoundingClientRect();
  const first = log.scrollTop + top - window.top - room;
  const last = first + height + 2 * room - log.clientHeight;
  return { first, last };
}

export class Scrolling {
  readonly #log: HTMLElement;
  readonly #button: HTMLButtonElement;
  #isAway = false;
  #restsAt = 0;
  #unseen: HTMLElement | undefined;

  constructor(log: HTMLElement, button: HTMLButtonElement) {
    this.#log = log;
    this.#button = button;
    button.hidden = true;
    log.addEventListener("scroll", () => this.noticeThePlace());
    button.addEventListener("click", () => {
      if (this.#unseen !== undefined) this.bring(this.#unseen);
      log.focus({ preventScroll: true });
    });
  }

  noticeThePlace() {
    const { scrollTop, scrollHeight, clientHeight } = this.#log;
    const isAtTheEnd = scrollTop + clientHeight >= scrollHeight - room;
    const hasMoved = Math.abs(scrollTop - this.#restsAt) > 1;
    if (isAtTheEnd) this.#isAway = false;
    else if (hasMoved) this.#isAway = true;
    if (this.#unseen !== undefined && this.#isSeen(this.#unseen))
      this.#setUnseen(undefined);
  }

  bring(element: HTMLElement) {
    const { first, last } = placeIn(this.#log, element);
    this.#isAway = false;
    this.#setUnseen(undefined);
    this.#log.scrollTop = Math.min(first, Math.max(last, this.#log.scrollTop));
    this.#restsAt = this.#log.scrollTop;
  }

  tellOf(element: HTMLElement) {
    if (this.#isAway && !this.#isSeen(element)) this.#setUnseen(element);
    else if (!this.#isAway) this.bring(element);
  }

  forget() {
    this.#isAway = false;
    this.#setUnseen(undefined);
  }

  #setUnseen(element: HTMLElement | undefined) {
    this.#unseen = element;
    this.#button.hidden = element === undefined;
  }

  #isSeen(element: HTMLElement) {
    const { first } = placeIn(this.#log, element);
    const { scrollTop, clientHeight } = this.#log;
    return (
      first + room >= scrollTop && first + 2 * room < scrollTop + clientHeight
    );
  }
}
