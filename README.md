# pebble

A browser extension to change the page that is open: a person points at a part of the page and says what to change.

What it does now: a press on its action turns it on for that tab. The part under the pointer is outlined, and a click picks it and opens a tooltip with a field for what to change. Escape goes back by one step, and a second press on the action turns pebble off. Sending goes nowhere yet, and the tooltip says so.

It asks for no access to a site, and reaches a page only after a press on its action there.

The specs are in `specs/`, one folder a part, and a change to them is a unit in `units/`, kept with `spec-units`.

## Try it

It needs Node 26, pnpm and Chrome 123 or later.

```sh
git submodule update --init
pnpm install
pnpm run build
```

The build writes the folder `dist`. Open `chrome://extensions`, turn on the developer mode, press "Load unpacked" and choose that folder.

## Checks

```sh
pnpm run check
```

It runs every check. It needs Rust, and it downloads the Chrome that the tests start into `~/.cache/puppeteer`.

## Licence

Apache-2.0, in `LICENSE`.
