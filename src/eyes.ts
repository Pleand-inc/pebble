import type { Bytes } from "pebble/src/numbers";
import { thePageItself } from "pebble/src/original-page";
import { seenOfThePage } from "pebble/src/seen";

globalThis.eyesOfPebble = {
  seenOfThePage: (room: Bytes) =>
    seenOfThePage(
      {
        original: thePageItself,
        originalText: ({ data }) => data,
        originalAddress: (image) => image.getAttribute("src") ?? "",
        ofPebble: undefined,
      },
      room,
    ),
};
