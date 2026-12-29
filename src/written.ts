export type Spot = "text" | "src" | "srcset";

export type Wanted = Map<Text | Element, Map<Spot, string>>;

interface Writing {
  original: string | null;
  written: string;
}

function readAt(node: Text | Element, spot: Spot) {
  if (node instanceof Text) return node.data;
  return node.getAttribute(spot);
}

function writeAt(node: Text | Element, spot: Spot, value: string | null) {
  if (node instanceof Text) node.data = value ?? "";
  else if (value === null) node.removeAttribute(spot);
  else node.setAttribute(spot, value);
}

export function want(
  wanted: Wanted,
  node: Text | Element,
  { spot, value }: { spot: Spot; value: string },
) {
  const before = wanted.get(node) ?? new Map<Spot, string>();
  before.set(spot, value);
  wanted.set(node, before);
}

export class Written {
  readonly #writings = new Map<Text | Element, Map<Spot, Writing>>();

  originalAt(node: Text | Element, spot: Spot) {
    const writing = this.#writings.get(node)?.get(spot);
    return writing === undefined ? readAt(node, spot) : writing.original;
  }

  originalText(node: Text) {
    return this.originalAt(node, "text") ?? "";
  }

  giveUpWhatThePageWrote() {
    this.#forEach((node, spot, { written }) => {
      if (readAt(node, spot) !== written) this.#forget(node, spot);
    });
  }

  draw(wanted: Wanted) {
    this.#forEach((node, spot, { original }) => {
      if (wanted.get(node)?.has(spot) === true) return;
      writeAt(node, spot, original);
      this.#forget(node, spot);
    });
    for (const [node, values] of wanted)
      for (const [spot, value] of values) this.#write(node, spot, value);
  }

  #write(node: Text | Element, spot: Spot, written: string) {
    const original = this.originalAt(node, spot);
    if (readAt(node, spot) !== written) writeAt(node, spot, written);
    const writings = this.#writings.get(node) ?? new Map<Spot, Writing>();
    writings.set(spot, { original, written });
    this.#writings.set(node, writings);
  }

  #forget(node: Text | Element, spot: Spot) {
    const writings = this.#writings.get(node);
    writings?.delete(spot);
    if (writings?.size === 0) this.#writings.delete(node);
  }

  #forEach(
    visit: (node: Text | Element, spot: Spot, writing: Writing) => void,
  ) {
    for (const [node, writings] of this.#writings)
      for (const [spot, writing] of writings) visit(node, spot, writing);
  }
}
