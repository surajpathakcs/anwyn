// Keys pressed in another site's frame never reach the page, Escape included. So a press on their player keeps the
// focus here. Someone who goes into it with Tab is left there. No React.

export function keepFocus(film: HTMLElement): () => void {
  /** Tab was the last thing used. Not on a timer: the focus can take a while to reach another site's frame. */
  let tabbed = false;
  let timer = 0;
  const inFrame = (): boolean => document.activeElement?.parentElement === film;
  const back = (): void => {
    if (inFrame() && !document.fullscreenElement) film.focus({ preventScroll: true });
  };
  const onKey = (event: KeyboardEvent): void => {
    tabbed = event.key === "Tab";
  };
  /** The pointer has to come over their player before it can press it. */
  const onPointer = (): void => {
    tabbed = false;
  };
  /** The window loses the focus when their frame gets it. Firefox says which has it only afterwards, so `back` looks. */
  const onBlur = (): void => {
    if (tabbed) return;
    clearTimeout(timer);
    timer = window.setTimeout(back, 0);
  };
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("pointerover", onPointer, true);
  window.addEventListener("blur", onBlur);
  document.addEventListener("fullscreenchange", back);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("pointerover", onPointer, true);
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("fullscreenchange", back);
  };
}
