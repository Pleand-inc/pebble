export function withItsAncestors(element: Element) {
  const line = [element];
  let above = element.parentElement;
  while (above !== null) {
    line.push(above);
    above = above.parentElement;
  }
  return line;
}
