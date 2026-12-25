// Keeps the text round the word on its lines: how much room the box has to keep for each word, so that none jumps.
import { make } from "./scene";

export interface Room {
  width: number;
  height: number;
}

/** Where the lines of everything near the word fall, and how high it all is. */
function linesOf(block: Element, box: Element): string {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const { top, height } = block.getBoundingClientRect();
  const found = [String(Math.round(height))];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (box.contains(node) || !node.nodeValue?.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width > 1) found.push(`${String(Math.round(r.top - top))}:${String(Math.round(r.width))}`);
    }
  }
  return found.join(" ");
}

/** The paragraph the word is in. */
export function blockOf(box: Element): Element {
  let at = box.parentElement;
  while (at?.parentElement && getComputedStyle(at).display.startsWith("inline")) at = at.parentElement;
  return at ?? box;
}

export function keep(box: HTMLElement, room?: Room): void {
  box.style.minWidth = room ? `min(100%, ${String(room.width)}px)` : "";
  box.style.minHeight = room ? `${String(room.height)}px` : "";
}

/**
 * The room that has to be kept, by word. Most need none; where a short word would let the next line's text climb up,
 * the box stays as big as for the longest.
 */
export function hold(box: HTMLElement, now: HTMLElement, words: readonly string[]): Map<string, Room> {
  const held = new Map<string, Room>();
  if (words.length < 2) return held;
  const block = blockOf(box);
  // Not laid out at all: nothing to keep.
  if (!block.getBoundingClientRect().width) return held;
  // Each word stands there for a moment, unseen: only the page itself knows where its lines then fall.
  now.style.display = "none";
  keep(box);
  const probe = make(box, "anwyn-words-stand");
  const room = { width: 0, height: 0 };
  const lines = words.map((word) => {
    probe.textContent = word;
    const { width, height } = box.getBoundingClientRect();
    room.width = Math.max(room.width, width);
    room.height = Math.max(room.height, height);
    return linesOf(block, box);
  });
  keep(box, room);
  const most = linesOf(block, box);
  words.forEach((word, i) => {
    if (lines[i] !== most) held.set(word, room);
  });
  probe.remove();
  now.style.display = "";
  keep(box);
  return held;
}
