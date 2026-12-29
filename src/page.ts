import { Pebble } from "pebble/src/pebble";

if (globalThis.pebble === undefined) Pebble.turnOn();
else globalThis.pebble.turnOff();
