export type Goal =
  | { kind: "gone" }
  | { kind: "moved"; into: Element; before: Element | undefined };

export type Goals = Map<Element, Goal>;

interface Placed {
  goal: Goal;
  marker: Text;
  parent: ParentNode | null;
}

function isTheSameGoal(one: Goal, other: Goal | undefined) {
  if (one.kind === "gone" || other?.kind !== "moved")
    return one.kind === other?.kind;
  return one.into === other.into && one.before === other.before;
}

export class Places {
  readonly #placed = new Map<Element, Placed>();
  readonly #elementOf = new Map<Node, Element>();

  get isEmpty() {
    return this.#placed.size === 0;
  }

  elementAt(marker: Node) {
    return this.#elementOf.get(marker);
  }

  isElsewhere(element: Element) {
    return this.#placed.has(element);
  }

  standsInFor(element: Element) {
    const holder = this.#holderThatIsGone(element);
    const marker = holder && this.#placed.get(holder)?.marker;
    if (marker === undefined) return undefined;
    let next = marker.nextSibling;
    while (next !== null) {
      if (next instanceof Element && next.checkVisibility()) return next;
      next = next.nextSibling;
    }
    return marker.parentElement ?? undefined;
  }

  giveUpWhatThePageTook() {
    for (const [element, { marker, parent }] of this.#placed) {
      const isTaken = element.parentNode !== parent;
      const isLost = !this.#standsInThePage(marker);
      if (!isTaken && !isLost) continue;
      if (isLost && !isTaken) element.remove();
      marker.remove();
      this.#forget(element);
    }
  }

  put(goals: Goals) {
    if (this.#isPut(goals)) return;
    this.putBack();
    for (const [element, goal] of goals) this.#putOne(element, goal);
  }

  putBack() {
    for (const [element, { marker }] of this.#placed) {
      marker.replaceWith(element);
      this.#forget(element);
    }
  }

  #isPut(goals: Goals) {
    const elements = [...this.#placed.keys()];
    return (
      elements.length === goals.size &&
      [...goals].every(
        ([element, goal], index) =>
          elements[index] === element &&
          isTheSameGoal(goal, this.#placed.get(element)?.goal),
      )
    );
  }

  #putOne(element: Element, goal: Goal) {
    if (element.parentNode === null) return;
    if (goal.kind === "moved" && element.contains(goal.into)) return;
    const marker = document.createTextNode("");
    element.replaceWith(marker);
    if (goal.kind === "moved")
      goal.into.insertBefore(element, this.#childAt(goal));
    this.#placed.set(element, { goal, marker, parent: element.parentNode });
    this.#elementOf.set(marker, element);
  }

  #childAt({ into, before }: Extract<Goal, { kind: "moved" }>) {
    if (before === undefined) return null;
    const marker = this.#placed.get(before)?.marker;
    return [marker, before].find((each) => each?.parentNode === into) ?? null;
  }

  #holderThatIsGone(element: Element) {
    for (const [each, { goal }] of this.#placed)
      if (goal.kind === "gone" && each.contains(element)) return each;
    return undefined;
  }

  #standsInThePage(node: Node) {
    let root = node.getRootNode();
    while (root instanceof Element) {
      const marker = this.#placed.get(root)?.marker;
      if (marker === undefined) return false;
      root = marker.getRootNode();
    }
    return root === document;
  }

  #forget(element: Element) {
    const marker = this.#placed.get(element)?.marker;
    if (marker !== undefined) this.#elementOf.delete(marker);
    this.#placed.delete(element);
  }
}
