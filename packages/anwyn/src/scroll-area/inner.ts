// One area inside another: the bars of the outer lie over the inner's, so they make way while the mouse is on it.
// No React.

/** An area with something to scroll. */
const AREA = '.anwyn-scroll:not([data-anwyn-scrolls=""])';

export function makeWay(root: HTMLElement, viewport: HTMLElement): () => void {
  const look = (event: PointerEvent): void => {
    const { target, clientX, clientY } = event;
    if (!(target instanceof Element) || root.hasAttribute("data-anwyn-held")) return;
    const isOnRail = target.closest(".anwyn-scroll-rail")?.parentElement === root;
    const inner = isOnRail
      ? document.elementsFromPoint(clientX, clientY).some((el) => viewport.contains(el) && el.closest(AREA) !== root)
      : viewport.contains(target) && target.closest(AREA) !== root;
    if (inner !== root.hasAttribute("data-anwyn-yields")) root.toggleAttribute("data-anwyn-yields", inner);
  };
  const leave = (): void => root.removeAttribute("data-anwyn-yields");

  // What was scrolled under a mouse that rests is only told of by the second.
  root.addEventListener("pointermove", look);
  root.addEventListener("pointerover", look);
  root.addEventListener("pointerleave", leave);
  return () => {
    root.removeEventListener("pointermove", look);
    root.removeEventListener("pointerover", look);
    root.removeEventListener("pointerleave", leave);
    leave();
  };
}
