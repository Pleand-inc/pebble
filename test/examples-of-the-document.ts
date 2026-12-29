import { readFileSync } from "node:fs";
import { join } from "node:path";

import { repository } from "pebble/test/browser-with-pebble";
import { z } from "zod";

const anyFields = z.looseObject({});

const partsWithFields = z.looseObject({
  part: anyFields.optional(),
  place: anyFields.optional(),
  seen: anyFields.optional(),
});

export function theDocument() {
  return readFileSync(join(repository, "docs/protocol.md"), "utf8");
}

export function examplesOf(kind: string, address: string) {
  const blocks = theDocument().matchAll(
    /^```json (?<named>[\w-]+)\n(?<body>.+?)^```$/gmsu,
  );
  return Array.from(blocks, ({ groups }) => groups)
    .filter((block) => block?.named === kind)
    .map((block) =>
      anyFields.parse(
        JSON.parse(
          (block?.body ?? "").replace("https://example.com/", `${address}/`),
        ),
      ),
    );
}

function namesIn(fields: object | undefined) {
  return fields && Object.keys(fields).toSorted();
}

export function fieldsOf(value: unknown) {
  const { part, place, seen, ...others } = partsWithFields.parse(value);
  return {
    fields: namesIn(others),
    fieldsOfThePart: namesIn(part),
    fieldsOfThePlace: namesIn(place),
    fieldsOfWhatIsSeen: namesIn(seen),
  };
}
