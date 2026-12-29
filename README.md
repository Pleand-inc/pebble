# pebble

A browser extension to change the page that is open: a person points at a part of the page and says what to change.

What it does now: a press on its action turns it on for that tab, and a bar of tools stands at the lower edge of the page. A second press on the action turns pebble off, and the page is the original again.

- "의견 남기기" points at a part. The part under the pointer is outlined, and a click picks it and opens a tooltip with a field for what to change. The words go to the server whose address the person set, with what the picked part is, and the tooltip shows what the server answers. Escape goes back by one step.
- "화면 전체에 말하기" opens a chat beside the page, for words about the page as a whole. It stays when the page is loaded again and when another page is opened in the tab. What is sent from the tooltip stands in it too.

A server can keep the changes as a draft before they are on the site. Then pebble draws them over the page at once, in each tab where it is on, and the bar has three tools more: "처음 화면 보기" shows the page without the draft, "되돌리기" takes the newest change back, and "반영" opens the list of the changes, with the step that puts them on the site when the server offers it. A talk about a part leaves a pin there, which opens the talk again.

An answer can hold an address, which a button opens in a new tab, and an offer: a step that the server takes only after the person pressed the button for it.

pebble brings no server of its own. [The protocol](docs/protocol.md) says what a server does so that pebble can be used with it.

At the install it asks for no access to a site, and it reaches a page only after a press on its action there. When the person connects a server, Chrome asks them for the access to that one origin. When that server keeps a draft of a site, pebble asks once whether it may stand on that one site without a press. With that access the changes are there again after a reload and on the other pages of the site; without it, a press on the action shows them again.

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

It runs every check. It downloads the release of `spec-units` that `released-tools.json` names into the cache folder of the user, and the Chrome that the tests start into `~/.cache/puppeteer`.

## Licence

Apache-2.0, in `LICENSE`.
