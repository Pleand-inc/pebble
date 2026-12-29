const whatHides = {
  opacityProperty: true,
  visibilityProperty: true,
  contentVisibilityAuto: false,
} as const satisfies CheckVisibilityOptions;

const typedInto =
  'input:not([type="button"], [type="submit"], [type="reset"], [type="image"]), textarea, select, [contenteditable]:not([contenteditable="false"])';

export function isTyped(element: Element) {
  return element.matches(typedInto);
}

function nearestWithABox(element: Element) {
  let at = element;
  while (
    at.parentElement !== null &&
    getComputedStyle(at).display === "contents"
  )
    at = at.parentElement;
  return at;
}

export function isSeen(element: Element) {
  const holder = nearestWithABox(element);
  if (!holder.checkVisibility(whatHides)) return false;
  const { width, height } = holder.getBoundingClientRect();
  return width > 1 && height > 1;
}

export function isTextThatIsSeen(node: Text) {
  const { parentElement } = node;
  if (parentElement === null || parentElement.closest(typedInto) !== null)
    return false;
  const range = document.createRange();
  range.selectNodeContents(node);
  const { width, height } = range.getBoundingClientRect();
  return width > 0 && height > 0 && isSeen(parentElement);
}
