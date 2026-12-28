import { Pebble } from "pebble/src/pebble";

declare global {
  var pebble: Pebble | undefined;
}

if (globalThis.pebble === undefined)
  globalThis.pebble = new Pebble(() => {
    globalThis.pebble = undefined;
  });
else globalThis.pebble.turnOff();
