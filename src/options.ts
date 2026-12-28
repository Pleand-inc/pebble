import {
  connect,
  currentServer,
  disconnect,
  serverAt,
} from "pebble/src/server";
import { sheetOf } from "pebble/src/sheets";
import { words } from "pebble/src/words";

import controls from "pebble/src/controls.css";
import look from "pebble/src/options.css";
import ofEachPage from "pebble/src/pages.css";

const { options } = words;

const title = document.createElement("h1");
const whatGoesOut = document.createElement("p");
const form = document.createElement("form");
const label = document.createElement("label");
const field = document.createElement("input");
const buttons = document.createElement("div");
const connecting = document.createElement("button");
const disconnecting = document.createElement("button");
const sentence = document.createElement("output");

function show(server: string | undefined, said: string) {
  disconnecting.hidden = server === undefined;
  sentence.textContent = said;
}

async function connectTo(written: string) {
  const server = serverAt(written);
  if (server === undefined) {
    sentence.textContent = options.notAnAddress;
    return;
  }
  if (!(await connect(server))) {
    sentence.textContent = options.refused;
    return;
  }
  field.value = server;
  show(server, options.connected);
}

async function disconnectNow() {
  await disconnect();
  field.value = "";
  field.focus();
  show(undefined, options.disconnected);
}

document.adoptedStyleSheets = [controls, ofEachPage, look].map(sheetOf);
title.textContent = options.title;
whatGoesOut.id = "what-goes-out";
whatGoesOut.textContent = options.whatGoesOut;
label.htmlFor = "server";
label.textContent = options.field;
field.id = "server";
field.inputMode = "url";
field.autocomplete = "off";
field.spellcheck = false;
field.setAttribute("aria-describedby", whatGoesOut.id);
connecting.textContent = options.connect;
disconnecting.type = "button";
disconnecting.className = "second";
disconnecting.textContent = options.disconnect;
buttons.className = "buttons";
buttons.append(connecting, disconnecting);
form.append(label, field, buttons, sentence);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  void connectTo(field.value.trim());
});
disconnecting.addEventListener("click", () => void disconnectNow());

void currentServer().then((server) => {
  field.value = server ?? "";
  show(server, "");
  document.body.append(title, whatGoesOut, form);
});
