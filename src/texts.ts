const holdsNoTextToRead = "script, style, noscript, template";

export function collapsed(text: string) {
  return text.replaceAll(/\s+/gu, " ").trim();
}

export function textsIn(scope: Node) {
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  const texts = new Array<Text>();
  while (walker.nextNode() !== null) {
    const { currentNode } = walker;
    if (
      currentNode instanceof Text &&
      currentNode.parentElement?.closest(holdsNoTextToRead) == null
    )
      texts.push(currentNode);
  }
  return texts;
}

export function withTheSpacesOf(text: string, written: string) {
  const [before = ""] = /^\s*/u.exec(text) ?? [];
  const [after = ""] = /\s*$/u.exec(text) ?? [];
  return `${before}${written}${after}` as const;
}
