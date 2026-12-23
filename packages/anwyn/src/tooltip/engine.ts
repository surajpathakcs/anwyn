// Shows and hides one popover beside an element. No React.
import { prefersReducedMotion } from "../internal/media";
import { place } from "./place";
import { claim, isWarm, release, type Kind, type Out } from "./store";
import type { TooltipSide } from "./types";

/** How long the mouse has to get from the element into what it opened, in milliseconds. */
const GRACE = 120;

export interface PopupOptions {
  kind: Kind;
  delay: number;
  side: TooltipSide;
  /** Between the element and the popover, in CSS pixels. */
  gap: number;
}

export interface Popup {
  /** The mouse came onto the element. */
  over: (anchor: HTMLElement, pointer: { pointerType: string; clientY: number }) => void;
  /** It left the element, or what it opened. */
  out: () => void;
  /** It came onto what was opened. */
  hold: () => void;
  focus: (anchor: HTMLElement) => void;
  blur: () => void;
  press: () => void;
  hide: () => void;
  /** Leans towards a mouse at `x`. */
  lean: (x: number) => void;
  dispose: () => void;
}

/** A press also focuses, and must not open. A keyboard's focus shows a ring; that's the sign. */
function isKeyboardFocus(el: HTMLElement): boolean {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true; // no such selector here
  }
}

export function createPopup(box: HTMLElement, options: () => PopupOptions): Popup {
  let anchor: HTMLElement | null = null;
  let open = false;
  let pressed = false;
  /** Which line of a link that wraps the mouse came onto. */
  let pointerY: number | null = null;
  let timer: number | undefined;

  const stop = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };

  const lineOf = (el: HTMLElement): DOMRect => {
    const lines = [...el.getClientRects()];
    const under = lines.find((line) => pointerY !== null && pointerY >= line.top && pointerY <= line.bottom);
    return under ?? lines.at(0) ?? el.getBoundingClientRect();
  };

  const lay = (): void => {
    if (!anchor) return;
    const { side, gap } = options();
    const page = document.documentElement;
    // Measured from the corner: near an edge it would be squeezed narrower.
    box.style.left = box.style.top = "0px";
    const at = place({
      anchor: lineOf(anchor),
      size: { width: box.offsetWidth, height: box.offsetHeight },
      view: { width: page.clientWidth || window.innerWidth, height: page.clientHeight || window.innerHeight },
      side,
      gap,
    });
    box.style.left = `${at.left}px`;
    box.style.top = `${at.top}px`;
    box.style.setProperty("--anwyn-arrow", `${at.arrow}px`);
    box.setAttribute("data-side", at.side);
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    // Only the tooltip goes: a dialog around it stays.
    event.preventDefault();
    event.stopPropagation();
    hide();
  };

  const listen = (on: boolean): void => {
    const change = on ? "addEventListener" : "removeEventListener";
    document[change]("keydown", onKey as EventListener, true);
    window[change]("scroll", lay, true);
    window[change]("resize", lay);
  };

  const shut = (): void => {
    stop();
    if (!open) return;
    open = false;
    listen(false);
    if ("hidePopover" in box) box.hidePopover();
    box.removeAttribute("data-anwyn-open");
  };

  const me: Out = {
    kind: options().kind,
    rect: () => box.getBoundingClientRect(),
    drop: () => {
      box.setAttribute("data-anwyn-instant", "");
      shut();
    },
  };

  const hide = (): void => {
    stop();
    if (!open) return;
    release(me, performance.now());
    box.removeAttribute("data-anwyn-instant");
    shut();
  };

  /** The pill that was there moves and reshapes into this one. */
  const travel = (from: DOMRect): void => {
    if (prefersReducedMotion() || !("animate" in box)) return;
    const to = { left: box.style.left, top: box.style.top, width: box.offsetWidth, height: box.offsetHeight };
    const timing = { duration: 260, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" };
    box.animate(
      [
        { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
        { left: to.left, top: to.top, width: `${to.width}px`, height: `${to.height}px` },
      ],
      timing,
    );
    // Its words are laid out for where it's going, and come in once the pill is nearly there: on the way they'd wrap.
    const size = { width: `${to.width}px`, height: `${to.height}px` };
    box.firstElementChild?.animate(
      [
        { ...size, opacity: 0 },
        { ...size, opacity: 0, offset: 0.35 },
        { ...size, opacity: 1 },
      ],
      { duration: timing.duration },
    );
  };

  const show = (): void => {
    stop();
    if (open || !anchor?.isConnected) return;
    const from = claim(me, performance.now());
    open = true;
    if (from) box.setAttribute("data-anwyn-instant", "");
    else box.removeAttribute("data-anwyn-instant");
    box.style.setProperty("--anwyn-lean", "0");
    if ("showPopover" in box) box.showPopover();
    box.setAttribute("data-anwyn-open", "");
    lay();
    if (from) travel(from);
    listen(true);
  };

  return {
    over(el, { pointerType, clientY }) {
      if (pointerType === "touch") return;
      stop();
      if (open) return;
      anchor = el;
      pointerY = clientY;
      const { kind, delay } = options();
      const wait = kind === "tip" && isWarm(performance.now()) ? 0 : delay;
      if (wait > 0) timer = window.setTimeout(show, wait);
      else show();
    },
    out() {
      stop();
      if (open) timer = window.setTimeout(hide, GRACE);
    },
    hold: stop,
    focus(el) {
      if (pressed || !isKeyboardFocus(el)) return;
      anchor = el;
      pointerY = null;
      // A card waits its moment even for the keyboard, so tabbing through a paragraph stays calm.
      if (options().kind === "tip") show();
      else {
        stop();
        timer = window.setTimeout(show, options().delay);
      }
    },
    blur() {
      pressed = false;
      hide();
    },
    press() {
      pressed = true;
      hide();
    },
    hide,
    lean(x) {
      if (!open || !anchor || prefersReducedMotion()) return;
      const line = lineOf(anchor);
      const lean = line.width ? Math.max(-1, Math.min(1, ((x - line.left) / line.width) * 2 - 1)) : 0;
      box.style.setProperty("--anwyn-lean", lean.toFixed(3));
    },
    dispose() {
      if (open) release(me, -Infinity);
      me.drop();
    },
  };
}
