import { isOnTheSite, state } from "pebble/src/draft";
import type { Change, Draft, State } from "pebble/src/draft";
import { howMany } from "pebble/src/numbers";

export interface ReadChange {
  change: Change;
  states: State[];
}

const nothing = document.createDocumentFragment();

export function isASelector(selector: string) {
  try {
    nothing.querySelector(selector);
    return true;
  } catch {
    return false;
  }
}

function isAPath(pattern: string) {
  try {
    return new URLPattern({ pathname: pattern }).pathname !== "";
  } catch {
    return false;
  }
}

function isACondition(condition: string) {
  const { media } = matchMedia(condition);
  return !media.split(",").some((each) => each.trim() === "not all");
}

function looksThatChromeTakes(looks: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(looks).filter(([property, value]) =>
      CSS.supports(property, value),
    ),
  );
}

function selectorsIn(read: Exclude<State, { target: "product" }>) {
  return read.target === "move"
    ? [read.selector, read.into, read.before ?? read.into]
    : [read.selector];
}

function readAState(written: unknown) {
  const { data } = state.safeParse(written);
  if (data === undefined || data.target === "product")
    return { read: data, isWhole: data !== undefined };
  const { pages = [] } = data;
  if (!selectorsIn(data).every(isASelector) || !pages.every(isAPath))
    return { read: undefined, isWhole: false };
  if (data.target !== "look") return { read: data, isWhole: true };
  if (data.within !== undefined && !isACondition(data.within))
    return { read: undefined, isWhole: false };
  const looks = looksThatChromeTakes(data.looks);
  const isWhole = Object.keys(looks).length === Object.keys(data.looks).length;
  return { read: { ...data, looks }, isWhole };
}

export function readTheStates(draft: Draft) {
  const waiting = draft.changes.filter((each) => !isOnTheSite(each));
  const read = waiting.map((change) => ({
    change,
    states: change.states.map(readAState),
  }));
  return {
    changes: read.map(({ change, states }) => ({
      change,
      states: states.flatMap((each) => each.read ?? []),
    })) satisfies ReadChange[],
    leftOut: howMany.of(
      read.flatMap(({ states }) => states).filter((each) => !each.isWhole)
        .length,
    ),
  };
}

function pathOf(address: string) {
  return URL.canParse(address) ? new URL(address).pathname : undefined;
}

export function holdsHere(read: State, { page }: Change) {
  if (read.target === "product" || read.reach === "everywhere") return true;
  const { pathname } = location;
  if (read.pages === undefined) return pathOf(page) === pathname;
  return read.pages.some((pattern) =>
    new URLPattern({ pathname: pattern }).test({ pathname }),
  );
}
