// Hears of everything that happens beside an open panel. No React.

/** A finger that moves further than this is scrolling (px). */
const STILL = 10;

interface Outside {
  /** The panel and what it belongs to. */
  inside: () => (HTMLElement | null)[];
  /** Pressed, or the focus went there. */
  onLeave: () => void;
  onEscape: (event: KeyboardEvent) => void;
}

export function watchOutside({ inside, onLeave, onEscape }: Outside): () => void {
  let touch: { id: number; x: number; y: number } | null = null;
  const isIn = (target: EventTarget | null): boolean =>
    target instanceof Node && inside().some((el) => el?.contains(target));

  // Never prevented: the press still does what it was meant to do.
  const onDown = (event: PointerEvent): void => {
    touch = null;
    if (isIn(event.target)) return;
    const page = document.documentElement;
    const onScrollbar = event.target === page && page.clientWidth > 0 && event.clientX >= page.clientWidth;
    if (onScrollbar) return;
    // A finger may be about to scroll, which only moves the panel along.
    if (event.pointerType === "touch") touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    else onLeave();
  };
  const onUp = (event: PointerEvent): void => {
    const from = touch?.id === event.pointerId ? touch : null;
    touch = null;
    if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) < STILL) onLeave();
  };
  const onCancel = (): void => {
    touch = null;
  };
  const onFocus = (event: FocusEvent): void => {
    if (event.target !== document && !isIn(event.target)) onLeave();
  };
  const onKey = (event: KeyboardEvent): void => {
    // While a word is being composed, Escape only drops that word.
    if (event.key === "Escape" && !event.defaultPrevented && !event.isComposing) onEscape(event);
  };
  // A press in an iframe is never heard here, but the focus goes into it.
  const onBlur = (): void => {
    if (document.activeElement instanceof HTMLIFrameElement && !isIn(document.activeElement)) onLeave();
  };

  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("pointerup", onUp, true);
  document.addEventListener("pointercancel", onCancel, true);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("keydown", onKey);
  window.addEventListener("blur", onBlur);
  return () => {
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("pointerup", onUp, true);
    document.removeEventListener("pointercancel", onCancel, true);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("blur", onBlur);
  };
}
