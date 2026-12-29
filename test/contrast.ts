import assert from "node:assert/strict";

function lightOf(color: string) {
  const channels = Array.from(color.matchAll(/[\d.]+/gu), ([text]) => {
    const share = Number(text) / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  const [red, green, blue] = channels;
  assert.ok(
    red !== undefined && green !== undefined && blue !== undefined,
    `not a color: ${color}`,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastOf(one: string, other: string) {
  const [darker = 0, lighter = 0] = [lightOf(one), lightOf(other)].toSorted(
    (a, b) => a - b,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

export function isLight(color: string) {
  return lightOf(color) > 0.5;
}
