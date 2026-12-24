// Keeps an open panel beside its button, and says when to let it go. No React.
import { followAnchor, viewSize } from "../internal/follow-anchor";
import { SPARE, place } from "../internal/place";
import type { PopoverAlign, PopoverSide } from "./types";

/** Between the button and the panel, in CSS pixels. */
const GAP = 8;
const WITH_ARROW = 12;
/** With less room than this it lies over its button instead. */
const LEAST = 160;

export interface Stand {
  button: HTMLElement;
  /** What is moved. */
  shell: HTMLElement;
  /** What is seen, and scrolls. */
  panel: HTMLElement;
  options: () => { side: PopoverSide; align: PopoverAlign; arrow: boolean };
  /** The button has left the view. */
  onAway: () => void;
}

/** Puts it in place at once, then again whenever anything moves. Returns a way to stop. */
export function stand({ button, shell, panel, options, onAway }: Stand): () => void {
  let room = Infinity;
  const set = (name: string, value: number): void => shell.style.setProperty(`--anwyn-popover-${name}`, `${value}px`);

  const lay = (): void => {
    const view = viewSize();
    const { side, align, arrow } = options();
    if (room === Infinity) set("room", view.height - 2 * SPARE);
    set("view", view.width - 2 * SPARE);
    // Held in, it can't say how tall it would be; what it scrolls can.
    const held = panel.offsetHeight >= room - 1;
    const height = held ? panel.scrollHeight + panel.offsetHeight - panel.clientHeight : panel.offsetHeight;
    const spot = place({
      anchor: button.getBoundingClientRect(),
      size: { width: panel.offsetWidth, height },
      view,
      side,
      align,
      gap: arrow ? WITH_ARROW : GAP,
      least: LEAST,
      rtl: getComputedStyle(button).direction === "rtl",
    });
    room = spot.room;
    set("room", room);
    set("arrow", spot.arrow);
    shell.style.left = `${spot.left}px`;
    shell.style.top = `${spot.top}px`;
    shell.style.transformOrigin = `${spot.origin.x}px ${spot.origin.y}px`;
    shell.dataset.anwynSide = spot.side;
    shell.toggleAttribute("data-anwyn-scrolls", height > room);
    // The arrow is cut from the same paper, whatever a className has made of that.
    if (arrow) shell.style.setProperty("--anwyn-popover-arrow-colour", getComputedStyle(panel).backgroundColor);
  };

  return followAnchor({ anchor: button, panel, lay, onAway });
}
