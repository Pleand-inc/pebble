# pebble

A browser extension that edits the page that is open. A person turns it on for a tab, picks an element of the page by pointing at it, and changes the element in a panel beside the page. It works without a server, and a person who has one sets its address.

Nothing of it is built yet.

The specs are in `specs/`, one folder a part, and a change to them is a unit in `units/`, kept with `spec-units`.

## Checks

```sh
git submodule update --init
pnpm install
pnpm run specs:check
pnpm run comments:check
```

## Licence

Apache-2.0, in `LICENSE`.
