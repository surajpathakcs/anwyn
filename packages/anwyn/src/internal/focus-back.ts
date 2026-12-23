/** Puts the focus back where a dialog was opened from, without a ring if a pointer was last in use. */
export function focusBack(el: HTMLElement | null | undefined, pointed: boolean): void {
  if (!el) return;
  if (pointed) {
    el.setAttribute("data-anwyn-pointed", "");
    const clear = (): void => {
      el.removeAttribute("data-anwyn-pointed");
      el.removeEventListener("keydown", clear);
      el.removeEventListener("blur", clear);
    };
    el.addEventListener("keydown", clear);
    el.addEventListener("blur", clear);
  }
  el.focus({ preventScroll: true });
}

/** Watches whether a pointer or a key was last used in `el`. */
export function watchPointed(el: HTMLElement): { pointed: () => boolean; stop: () => void } {
  // Enter on a thumbnail opens it: that is a key too.
  let pointed = !document.activeElement?.matches(":focus-visible");
  const onPointer = (): void => {
    pointed = true;
  };
  const onKey = (): void => {
    pointed = false;
  };
  el.addEventListener("pointerdown", onPointer);
  el.addEventListener("keydown", onKey);
  return {
    pointed: () => pointed,
    stop() {
      el.removeEventListener("pointerdown", onPointer);
      el.removeEventListener("keydown", onKey);
    },
  };
}
