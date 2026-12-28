export type Size = Pick<DOMRectReadOnly, "width" | "height">;

export interface Box extends Size, Pick<DOMRectReadOnly, "x" | "y"> {}

const distance = 8;

export function insideOf(window: Size, box: Box) {
  const x = Math.max(box.x, 0);
  const y = Math.max(box.y, 0);
  const width = Math.min(box.x + box.width, window.width) - x;
  const height = Math.min(box.y + box.height, window.height) - y;
  if (width <= 0 || height <= 0) return undefined;
  return { x, y, width, height } satisfies Box;
}

export function placeOfTheTooltip(window: Size, part: Box, tooltip: Size) {
  const under = part.y + part.height + distance;
  const over = part.y - distance - tooltip.height;
  const lowest = window.height - distance - tooltip.height;
  const rightmost = window.width - distance - tooltip.width;
  const wanted = under <= lowest || over < distance ? under : over;
  return {
    x: Math.max(distance, Math.min(part.x, rightmost)),
    y: Math.max(distance, Math.min(wanted, lowest)),
  };
}

export function hasASize({ width, height }: Size) {
  return width > 0 && height > 0;
}
