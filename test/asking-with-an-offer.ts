import type { BrowserWithPebble } from "pebble/test/browser-with-pebble";
import { openWithAChat, sendInTheChat } from "pebble/test/chat-of-pebble";
import { connect } from "pebble/test/options-of-pebble";
import {
  assertPicked,
  click,
  pressTheButton,
} from "pebble/test/pebble-in-a-page";
import { openAndSend, writeInTheField } from "pebble/test/sending-in-a-page";
import { answering, startAServer } from "pebble/test/server-for-pebble";
import type { Reply } from "pebble/test/server-for-pebble";
import { inTheChat, inTheTooltip } from "pebble/test/what-is-offered";
import type { Page } from "puppeteer-core";

export const offer = {
  id: "put-on-the-shop",
  label: "쇼핑몰에 반영",
  text: "사본의 변경을 쇼핑몰에 반영해요.\n손님에게 바로 보여요",
};

export const offering = answering({ kind: "said", text: "text", offer });

export const shownOffer = {
  heading: "서버의 제안",
  does: offer.text,
  label: offer.label,
  pressed: "",
};

export const noOffer = { heading: "", does: "", label: "", pressed: "" };

export const pressedOffer = {
  heading: "서버의 제안",
  does: offer.text,
  label: "",
  pressed: "눌렀어요",
};

export async function startAndConnect(
  running: BrowserWithPebble,
  ...replies: Reply[]
) {
  const server = await startAServer();
  await connect(running, server.address);
  server.answers(...replies);
  return server;
}

export async function sendFromTheTooltip(page: Page, words = "words") {
  await page.bringToFront();
  await click(page, "#part");
  await assertPicked(page, "#part");
  await writeInTheField(page, words);
  await pressTheButton(page);
}

export async function openInBoth(running: BrowserWithPebble, html?: string) {
  const { page, chat } = await openWithAChat(running, html);
  await sendFromTheTooltip(page);
  return {
    page,
    chat,
    places: [inTheTooltip(page), inTheChat(chat)],
  };
}

export const openings = [
  async (running: BrowserWithPebble) => {
    const page = await openAndSend(running);
    return { page, place: inTheTooltip(page) };
  },
  async (running: BrowserWithPebble) => {
    const { page, chat } = await openWithAChat(running);
    await sendInTheChat(chat, "words");
    return { page, place: inTheChat(chat) };
  },
];
