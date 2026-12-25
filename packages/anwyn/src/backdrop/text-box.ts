/** Where the text over it is: its middle and half its size in px from the root's top left. Zeros without any. */
export function textBox(root: HTMLElement, content: HTMLElement): [x: number, y: number, w: number, h: number] {
  const walk = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  while (walk.nextNode()) {
    if (!walk.currentNode.nodeValue?.trim()) continue;
    range.selectNodeContents(walk.currentNode);
    const box = range.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    left = Math.min(left, box.left);
    top = Math.min(top, box.top);
    right = Math.max(right, box.right);
    bottom = Math.max(bottom, box.bottom);
  }
  if (left > right) return [0, 0, 0, 0];
  const from = root.getBoundingClientRect();
  return [(left + right) / 2 - from.left, (top + bottom) / 2 - from.top, (right - left) / 2, (bottom - top) / 2];
}

/** Calls back when something in `content` changes that may have moved its text. */
export function watchText(content: HTMLElement, onChange: () => void): () => void {
  const size = new ResizeObserver(onChange);
  size.observe(content);
  const words = new MutationObserver(onChange);
  words.observe(content, { childList: true, characterData: true, subtree: true });
  let stopped = false;
  void document.fonts.ready.then(() => {
    if (!stopped) onChange();
  });
  return () => {
    stopped = true;
    size.disconnect();
    words.disconnect();
  };
}
