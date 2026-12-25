export interface Text {
  /** Its middle and half its size in px from the root's top left. Zeros without any. */
  box: [x: number, y: number, w: number, h: number];
  /** Its colours, as CSS has them, and how many px² of it each has. */
  inks: Map<string, number>;
}

/** Whether something between the weather and the text is what the text lies on: a button's colour, a card. */
function hasGround(el: Element | null, content: HTMLElement): boolean {
  for (let at = el; at && at !== content; at = at.parentElement) {
    const { backgroundColor, backgroundImage } = getComputedStyle(at);
    const alpha = /(?:^rgba\(.*,|\/)\s*([\d.]+)\)$/.exec(backgroundColor)?.[1] ?? 1;
    if (backgroundImage !== "none" || Number(alpha) >= 0.5) return true;
  }
  return false;
}

/** Where the text that lies straight on the weather is, and what colours it has. */
export function readText(root: HTMLElement, content: HTMLElement): Text {
  const walk = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const inks: Text["inks"] = new Map();
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  while (walk.nextNode()) {
    const { nodeValue, parentElement: el } = walk.currentNode;
    if (!el || !nodeValue?.trim()) continue;
    range.selectNodeContents(walk.currentNode);
    const box = range.getBoundingClientRect();
    // A px or less is only for screen readers.
    if (box.width < 2 || box.height < 2) continue;
    const { color, visibility } = getComputedStyle(el);
    if (visibility !== "visible" || hasGround(el, content)) continue;
    inks.set(color, (inks.get(color) ?? 0) + box.width * box.height);
    left = Math.min(left, box.left);
    top = Math.min(top, box.top);
    right = Math.max(right, box.right);
    bottom = Math.max(bottom, box.bottom);
  }
  if (left > right) return { box: [0, 0, 0, 0], inks };
  const from = root.getBoundingClientRect();
  return {
    box: [(left + right) / 2 - from.left, (top + bottom) / 2 - from.top, (right - left) / 2, (bottom - top) / 2],
    inks,
  };
}

/** Calls back when something changes that may have moved the text or given it another colour. */
export function watchText(root: HTMLElement, content: HTMLElement, onChange: () => void): () => void {
  const size = new ResizeObserver(onChange);
  size.observe(content);
  const written = new MutationObserver(onChange);
  const attributeFilter = ["class", "style"];
  written.observe(root, { attributeFilter });
  written.observe(content, { childList: true, characterData: true, subtree: true, attributeFilter });
  // A colour that fades into another is read as the old one when it begins.
  const faded = ({ propertyName }: TransitionEvent): void => {
    if (propertyName.endsWith("color")) onChange();
  };
  root.addEventListener("transitionend", faded);
  let stopped = false;
  void document.fonts.ready.then(() => {
    if (!stopped) onChange();
  });
  return () => {
    stopped = true;
    size.disconnect();
    written.disconnect();
    root.removeEventListener("transitionend", faded);
  };
}
