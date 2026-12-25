// Scrolls what's being written into view: the browser only does so for what it wrote itself. No React.

/** Room left between the caret and an edge (px). */
const SPARE = 12;

const shift = (top: number, bottom: number, from: number, to: number): number =>
  top < from ? top - from : bottom > to ? Math.min(bottom - to, top - from) : 0;

/** `over` and `under`: how much of the window is covered by something of ours. */
export function reveal(root: Element, box: DOMRect, { over = 0, under = 0 } = {}): void {
  let { top, bottom } = box;
  for (
    let el: Element | null = root;
    el && el !== document.body && el !== document.documentElement;
    el = el.parentElement
  ) {
    if (el.scrollHeight <= el.clientHeight || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    const { top: from, height } = el.getBoundingClientRect();
    const was = el.scrollTop;
    el.scrollTop += shift(top - SPARE, bottom + SPARE, from, from + height);
    top -= el.scrollTop - was;
    bottom -= el.scrollTop - was;
  }
  const view = window.visualViewport;
  const from = (view?.offsetTop ?? 0) + over;
  const to = (view ? view.offsetTop + view.height : window.innerHeight) - under;
  const by = shift(top - SPARE, bottom + SPARE, from, to);
  if (by !== 0) window.scrollBy({ top: by, behavior: "instant" });
}
