// Keeps the text round the word on its lines: how wide the box has to stay for each word, so that none jumps.

/** Where the lines of everything near the word fall. */
function linesOf(block: Element, box: Element): string {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const found: string[] = [];
  const top = block.getBoundingClientRect().top;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (box.contains(node) || !node.nodeValue?.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width > 1) found.push(`${String(Math.round(r.top - top))}:${String(Math.round(r.width))}`);
    }
  }
  return found.join(" ");
}

function blockOf(el: Element): Element {
  let at = el.parentElement;
  while (at?.parentElement && getComputedStyle(at).display.startsWith("inline")) at = at.parentElement;
  return at ?? el;
}

/**
 * The widths the box may not go below, by word. Most need none; where a short word would let the next line's text
 * climb up, the box stays as wide as the longest.
 */
export function hold(root: HTMLElement, box: HTMLElement, words: readonly string[]): Map<string, number> {
  const held = new Map<string, number>();
  if (words.length < 2) return held;
  const probe = document.createElement("span");
  probe.className = "anwyn-words-probe";
  box.append(probe);
  const widths = words.map((word) => {
    probe.textContent = word;
    return probe.getBoundingClientRect().width;
  });
  probe.remove();
  const block = blockOf(root);
  const { width, minWidth } = box.style;
  box.style.minWidth = "0";
  const at = (w: number): string => {
    box.style.width = `${String(w)}px`;
    return linesOf(block, box);
  };
  const widest = Math.max(...widths);
  const lines = at(widest);
  words.forEach((word, i) => {
    if (widths[i] < widest && at(widths[i]) !== lines) held.set(word, widest);
  });
  box.style.width = width;
  box.style.minWidth = minWidth;
  return held;
}
