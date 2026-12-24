// What can take the focus, and what else is open. No React.

const REACHABLE =
  'a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

const isShown = (el: HTMLElement): boolean =>
  !("checkVisibility" in el) || el.checkVisibility({ visibilityProperty: true });

/** Of a group of radios, Tab stops only at the chosen one. */
const isPassed = (el: HTMLElement): boolean =>
  el instanceof HTMLInputElement &&
  el.type === "radio" &&
  !el.checked &&
  el.name !== "" &&
  (el.form ?? document).querySelector(`input[type="radio"][name="${CSS.escape(el.name)}"]:checked`) !== null;

/** Where Tab stops inside `root`, in order. */
export const stopsIn = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(REACHABLE)].filter(
    (el) => el.tabIndex >= 0 && !el.matches(":disabled, [inert] *, [inert]") && isShown(el) && !isPassed(el),
  );

/** Whether focusing it brings up a phone's keyboard. */
export const takesText = (el: HTMLElement): boolean =>
  el.matches(
    'textarea, [contenteditable], input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"])',
  );

/** On its way out. The next Escape is no longer for that. */
const LEAVING = "[data-leaving], [data-anwyn-leaving], [data-anwyn-state='leaving']";

/** Whether something in `root` is open above it: a list, a menu, a dialog or another panel. Escape is for that first. */
export const hasLayer = (root: HTMLElement): boolean =>
  [...root.querySelectorAll<HTMLElement>("dialog[open], [popover]:not([role='tooltip'])")].some((el) => {
    if (el.matches(LEAVING)) return false;
    if (el.matches("dialog, [data-anwyn-state='open']")) return true;
    try {
      return el.matches(":popover-open");
    } catch {
      return false; // no such selector here
    }
  });

/** A press also focuses. A keyboard's focus shows a ring; that's the sign. */
export function isKeyboardFocus(el: HTMLElement): boolean {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true;
  }
}
