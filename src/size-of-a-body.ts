import { plain } from "code-checks/values/kind";
import { bytes } from "pebble/src/numbers";

const mostOfABody = 4_000_000;
const keptForTheIds = 1_000;

export function bytesOf(value: unknown) {
  return bytes.of(new TextEncoder().encode(JSON.stringify(value)).length);
}

export function roomBeside(others: object) {
  const room = mostOfABody - keptForTheIds - plain(bytesOf(others));
  return bytes.of(Math.max(0, room));
}
