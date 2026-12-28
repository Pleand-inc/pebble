# pebble

A browser extension to change the page that is open: a person points at a part of the page and says what to change.

What it does now: a press on its action turns it on for that tab. The part under the pointer is outlined, and a click picks it and opens a tooltip with a field for what to change. Escape goes back by one step, and a second press on the action turns pebble off. The words go to the server whose address the person set, with what the picked part is, and the tooltip shows what the server answers.

While pebble is on, the button "채팅 열기" at the lower edge of the page opens a chat beside it, for words about the page as a whole. It stays when the page is loaded again and when another page is opened in the tab. What is sent from the tooltip stands in it too.

An answer can hold an address, which a button opens in a new tab, and an offer: a step that the server takes only after the person pressed the button for it.

pebble brings no server of its own. [The protocol](docs/protocol.md) says what a server does so that pebble can be used with it.

At the install it asks for no access to a site, and it reaches a page only after a press on its action there. When the person connects a server, Chrome asks them for the access to that one origin.

The specs are in `specs/`, one folder a part, and a change to them is a unit in `units/`, kept with `spec-units`.

## Try it

It needs Node 26, pnpm and Chrome 123 or later.

```sh
git submodule update --init
pnpm install
pnpm run build
```

The build writes the folder `dist`. Open `chrome://extensions`, turn on the developer mode, press "Load unpacked" and choose that folder.

To set the address of the server, press the right mouse button on the action of pebble and choose the options. The button "서버 연결" of the tooltip and of the chat opens them too.

The id of the extension is `ghokpeoahgbjhdfhkehgmcejhlfcobbi` wherever the folder is loaded. It comes from the field `key` of `manifest.json`, which holds a public key and no secret. An upload to the store brings a key of the store.

## Checks

```sh
pnpm run check
```

It runs every check. It needs Rust, and it downloads the Chrome that the tests start into `~/.cache/puppeteer`.

## Licence

Apache-2.0, in `LICENSE`.
