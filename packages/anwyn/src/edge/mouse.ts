// Where the mouse is, also when it lies still and the page moves under it.
export function followMouse(
  to: (x: number, y: number) => void,
  onGone: () => void,
  signal: AbortSignal,
): { forget: () => void } {
  let last: PointerEvent | null = null;
  const tell = (): void => {
    if (last) to(last.clientX, last.clientY);
  };
  const forget = (): void => {
    last = null;
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    last = event;
    tell();
  };
  const onLeave = (): void => {
    forget();
    onGone();
  };
  window.addEventListener("pointermove", onMove, { passive: true, signal });
  window.addEventListener("scroll", tell, { passive: true, capture: true, signal });
  document.documentElement.addEventListener("pointerleave", onLeave, { signal });
  // The focus has come somewhere, and the light goes there.
  return { forget };
}
