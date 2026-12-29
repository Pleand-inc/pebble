import type {
  DraftOfAnAddress,
  HowItBegins,
  MessageOfAPage,
  Standing,
} from "pebble/src/standing";

let foundNoWorker = false;

async function told<Answer>(message: MessageOfAPage) {
  try {
    const answered = await chrome.runtime.sendMessage<
      MessageOfAPage,
      Answer | null
    >(message);
    return answered ?? undefined;
  } catch (failure) {
    foundNoWorker = chrome.runtime.id === undefined;
    throw failure;
  }
}

export function isReplaced() {
  return foundNoWorker;
}

export function tell(message: MessageOfAPage) {
  return told<null>(message);
}

export function standingAfter(message: MessageOfAPage) {
  return told<Standing>(message);
}

export function draftAfter(message: MessageOfAPage) {
  return told<DraftOfAnAddress>(message).catch(() => undefined);
}

export function workThatWasLeft() {
  return told<Standing[]>({ kind: "left" }).catch(() => undefined);
}

export function howItBegins() {
  return told<HowItBegins>({ kind: "begin" });
}

export function askForTheAccess() {
  return told<boolean>({ kind: "allow" }).catch(() => undefined);
}

export function tellWithoutWaiting(message: MessageOfAPage) {
  tell(message).catch(() => undefined);
}
