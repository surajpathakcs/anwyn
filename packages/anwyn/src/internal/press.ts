// Waits to see what a press on a thing turns into: a click, a scroll or carrying it. No React.

/** A mouse takes the thing after this far (px); a finger after holding this long (ms), if it stays this still (px). */
const SLOP = 5;
const HOLD = 220;
const STILL = 8;

export interface PressHandlers {
  lift: (x: number, y: number) => void;
  move: (x: number, y: number) => void;
  end: (keep: boolean) => void;
}

export interface PressStart {
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
}

/** Returns a way to call it off, leaving nothing behind. */
export function press(start: PressStart, { lift, move, end }: PressHandlers): () => void {
  const touch = start.pointerType === "touch";
  const added: (() => void)[] = [];
  // Removed one by one: each listener that goes on the window comes off it by name.
  const listen = <K extends keyof WindowEventMap>(
    type: K,
    act: (event: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ): void => {
    window.addEventListener(type, act, options);
    added.push(() => window.removeEventListener(type, act, options));
  };
  let lifted = false;
  let timer = 0;

  const stop = (): void => {
    clearTimeout(timer);
    for (const remove of added.splice(0)) remove();
  };
  const take = (x: number, y: number): void => {
    lifted = true;
    window.getSelection()?.removeAllRanges();
    lift(x, y);
  };
  /** `released`: the pointer is already up, so its click is on the way. */
  const finish = (keep: boolean, released: boolean): void => {
    stop();
    if (!lifted) return;
    // The click that follows a drag is not a click on anything.
    const swallow = (event: Event): void => {
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("click", swallow, true);
    const allow = (): void => window.removeEventListener("click", swallow, true);
    const later = (): void => {
      window.removeEventListener("pointerdown", pressed, true);
      window.removeEventListener("pointerup", later, true);
      setTimeout(allow, 0);
    };
    // A new press means the old one's click is never coming.
    const pressed = (): void => {
      later();
      allow();
    };
    if (released) later();
    else {
      window.addEventListener("pointerup", later, true);
      window.addEventListener("pointerdown", pressed, true);
    }
    end(keep);
  };

  listen("pointermove", (event) => {
    if (event.pointerId !== start.pointerId) return;
    const far = Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY);
    if (!lifted) {
      if (touch) {
        if (far > STILL) stop();
        return;
      }
      if (far < SLOP) return;
      take(start.clientX, start.clientY);
    }
    move(event.clientX, event.clientY);
  });
  const up = (keep: boolean) => (event: PointerEvent) => {
    if (event.pointerId === start.pointerId) finish(keep, true);
  };
  listen("pointerup", up(true));
  listen("pointercancel", up(false));
  listen("blur", () => finish(false, false));
  listen(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !lifted) return;
      event.preventDefault();
      event.stopPropagation();
      finish(false, false);
    },
    { capture: true },
  );
  const hold = (event: Event): void => {
    if (lifted) event.preventDefault();
  };
  // Asked for before the finger's touch begins, or the browser won't let it stop the scrolling.
  listen("touchmove", hold, { passive: false });
  listen("contextmenu", hold);
  listen("dragstart", (event) => event.preventDefault());
  if (touch)
    timer = window.setTimeout(() => {
      if ("vibrate" in navigator) navigator.vibrate(8);
      take(start.clientX, start.clientY);
    }, HOLD);

  return stop;
}
