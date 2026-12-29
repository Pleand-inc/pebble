declare global {
  interface IntersectionObserverInit {
    trackVisibility?: boolean;
    delay?: DOMHighResTimeStamp;
  }
  interface IntersectionObserverEntry {
    readonly isVisible: boolean;
  }
}

const restBeforeAPress = 500;
const shortestDelayOfChrome = 100;

export class Resting {
  readonly #button: HTMLButtonElement;
  readonly #ending = new AbortController();
  readonly #observer = new IntersectionObserver(
    (entries) => this.#see(entries.at(-1)?.isVisible === true),
    { trackVisibility: true, delay: shortestDelayOfChrome },
  );
  #since = performance.now();
  #isSeen: boolean | undefined;
  #place = "";

  constructor(box: HTMLElement, button: HTMLButtonElement) {
    this.#button = button;
    this.#observer.observe(box);
    document.addEventListener("visibilitychange", () => this.#beginAnew(), {
      signal: this.#ending.signal,
    });
    requestAnimationFrame(this.#follow);
  }

  get hasRested() {
    return (
      this.#isSeen === true &&
      this.#place === this.#placeNow() &&
      performance.now() - this.#since >= restBeforeAPress
    );
  }

  #beginAnew() {
    this.#since = performance.now();
  }

  #see(isSeen: boolean) {
    if (!isSeen || this.#isSeen === false) this.#beginAnew();
    this.#isSeen = isSeen;
  }

  #placeNow() {
    const { x, y, width, height } = this.#button.getBoundingClientRect();
    return [x, y, width, height].join(" ");
  }

  readonly #follow = () => {
    if (!this.#button.isConnected) {
      this.#observer.disconnect();
      this.#ending.abort();
      return;
    }
    const place = this.#placeNow();
    if (place !== this.#place) this.#beginAnew();
    this.#place = place;
    requestAnimationFrame(this.#follow);
  };
}
