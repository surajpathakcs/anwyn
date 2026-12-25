// Gives the focus back to what asked. If that has gone, as the button on a deleted row has, to whatever held it.
import { focusBack } from "../internal/focus-back";

const TAKES = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/** What held `el`, nearest first. Taken while it is still in the page. */
export function trailOf(el: Element | null): HTMLElement[] {
  const trail: HTMLElement[] = [];
  for (let at = el; at && at !== document.body && at !== document.documentElement; at = at.parentElement) {
    if (at instanceof HTMLElement) trail.push(at);
  }
  return trail;
}

const usable = (el: HTMLElement): boolean =>
  el.isConnected && !el.matches(":disabled") && !el.closest("[inert], [hidden]");

function focus(el: HTMLElement, pointed: boolean): void {
  if (!el.matches(TAKES)) {
    el.tabIndex = -1;
    el.addEventListener("blur", () => el.removeAttribute("tabindex"), { once: true });
  }
  focusBack(el, pointed);
}

export function giveBack(trail: readonly HTMLElement[], pointed: boolean): void {
  const find = (): HTMLElement | null => trail.find(usable) ?? document.querySelector<HTMLElement>("main, h1");
  let at = find();
  if (!at) return;
  focus(at, pointed);

  // The answer may be what takes it away, a moment or a whole request later. Until the visitor goes elsewhere.
  const watch = new MutationObserver(() => {
    if (!at || usable(at)) return;
    const now = document.activeElement;
    if (now && now !== document.body && now !== at) {
      stop();
      return;
    }
    at = find();
    if (at) focus(at, pointed);
  });
  const moved = (event: Event): void => {
    if (event.type === "pointerdown" || event.target !== at) stop();
  };
  function stop(): void {
    watch.disconnect();
    document.removeEventListener("focusin", moved);
    document.removeEventListener("pointerdown", moved, true);
  }
  watch.observe(document.body, {
    subtree: true,
    childList: true,
    attributeFilter: ["disabled", "hidden", "inert"],
  });
  document.addEventListener("focusin", moved);
  document.addEventListener("pointerdown", moved, true);
}
