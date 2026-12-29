import { plain } from "code-checks/values/kind";
import { hasASize } from "pebble/src/boxes";
import type { Draft } from "pebble/src/draft";
import type { Drawing } from "pebble/src/drawing";
import type { Shown } from "pebble/src/how-it-stands";
import type { Pin } from "pebble/src/pins";
import type { Place } from "pebble/src/protocol";
import { words } from "pebble/src/words";
import type { WorkThatWasLeft } from "pebble/src/work-that-was-left";

export interface TalkOnThePage {
  conversation: string;
  name: string;
  place: Place;
  left: Shown | undefined;
}

function isOfThisPage(page: string) {
  if (!URL.canParse(page)) return false;
  const { pathname, searchParams } = new URL(page);
  const here = new URLSearchParams(location.search);
  return (
    pathname === location.pathname &&
    [...searchParams].every(([name, value]) =>
      here.getAll(name).includes(value),
    )
  );
}

function nameOf(name: string | undefined, written: string | undefined) {
  return [name ?? words.talk.part, written ?? ""]
    .filter((each) => each !== "")
    .join(": ");
}

export function talksOnThePage(
  draft: Draft | undefined,
  left: WorkThatWasLeft,
  shown: Shown | undefined,
) {
  const kept = (draft?.talks ?? []).flatMap((talk) => {
    const { conversation, page, name, place, settled, turns } = talk;
    return place === undefined || settled || !isOfThisPage(page)
      ? []
      : [
          {
            conversation,
            name: nameOf(name, turns[0]?.words),
            place,
            left: left.of(conversation),
          } satisfies TalkOnThePage,
        ];
  });
  const known = new Set(kept.map(({ conversation }) => conversation));
  const onTheirWay = [
    ...left.talks.map((each) => each.shown),
    ...(shown?.isWaiting === true ? [shown] : []),
  ].flatMap((each) => {
    const { talk, page, words: written } = each;
    if (talk === undefined || known.has(talk.conversation)) return [];
    if (!isOfThisPage(page)) return [];
    return [
      {
        conversation: talk.conversation,
        name: nameOf(undefined, written),
        place: talk.place,
        left: left.of(talk.conversation),
      } satisfies TalkOnThePage,
    ];
  });
  return [...kept, ...onTheirWay] satisfies TalkOnThePage[];
}

export function partOfATalk(
  { place: { selector } }: Pick<TalkOnThePage, "place">,
  drawing: Drawing,
) {
  const [part] = drawing.find(selector);
  if (part === undefined) return undefined;
  const around = part.checkVisibility() ? part : drawing.standsInFor(part);
  return around === undefined ? undefined : { part, around };
}

function pointOf(place: Place, drawing: Drawing) {
  const found = partOfATalk({ place }, drawing);
  if (found === undefined) return undefined;
  const box = found.around.getBoundingClientRect();
  if (!hasASize(box)) return undefined;
  const isAtThePart = found.around === found.part;
  return {
    x: box.x + (isAtThePart ? plain(place.at.x) * box.width : 0),
    y: box.y + (isAtThePart ? plain(place.at.y) * box.height : 0),
  };
}

function stateOf({ left }: TalkOnThePage, isWaiting: boolean) {
  if (isWaiting || left?.isWaiting === true) return "working";
  return left === undefined ? "usual" : "new";
}

export function pinsOf(
  talks: readonly TalkOnThePage[],
  drawing: Drawing,
  isWaitingIn: (conversation: string) => boolean,
) {
  return talks.flatMap((talk) => {
    const { conversation, name, place } = talk;
    const point = pointOf(place, drawing);
    return point === undefined
      ? []
      : [
          {
            conversation,
            name,
            point,
            state: stateOf(talk, isWaitingIn(conversation)),
          } satisfies Pin,
        ];
  });
}
