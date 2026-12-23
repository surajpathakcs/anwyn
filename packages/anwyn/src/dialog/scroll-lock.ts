// Keeps the page still behind an open dialog, without the jump when its scrollbar goes. No React.
let locks = 0;
let undo = (): void => undefined;

/** Returns its release. The page moves again once every lock is released. */
export function lockScroll(): () => void {
  if (locks++ === 0) {
    const { style, clientWidth } = document.documentElement;
    const { overflow, scrollbarGutter } = style;
    if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
    style.overflow = "hidden";
    undo = () => Object.assign(style, { overflow, scrollbarGutter });
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) undo();
  };
}
