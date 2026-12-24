// The copy of an event that's in hand, in a layer above everything, and its flight to where the event is. No React.
import { prefersReducedMotion } from "../internal/media";
import { leadOf, partsOf } from "./find";

export interface Ghost {
  moveTo: (x: number, y: number) => void;
  /** The time it would have. */
  write: (when: string) => void;
  /** Flies to wherever its event is by now, and becomes it. */
  land: () => void;
  /** Gone at once. */
  drop: () => void;
}

const HOME = { duration: 300, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" };

export function createGhost(body: HTMLElement, layer: HTMLElement, chip: HTMLElement, width: number): Ghost {
  const id = chip.dataset.id ?? "";
  const ghost = chip.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("data-anwyn-held", "");
  for (const name of ["id", "data-id", "data-stop", "data-part", "style"]) ghost.removeAttribute(name);
  ghost.style.width = `${width}px`;
  ghost.style.height = `${chip.offsetHeight}px`;
  const when = ghost.querySelector(".anwyn-cal-when");
  layer.append(ghost);
  if ("showPopover" in layer && !layer.matches(":popover-open")) layer.showPopover();

  let gone = false;
  const done = (): void => {
    if (gone) return;
    gone = true;
    ghost.remove();
    for (const part of partsOf(body, id)) {
      part.removeAttribute("data-anwyn-flying");
      part.removeAttribute("data-anwyn-away");
    }
    if (!layer.firstChild && "hidePopover" in layer && layer.isConnected && layer.matches(":popover-open"))
      layer.hidePopover();
  };

  return {
    moveTo: (x, y) => {
      ghost.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
    },
    write: (text) => {
      if (when && when.textContent !== text) when.textContent = text;
    },
    land() {
      ghost.removeAttribute("data-anwyn-held");
      for (const part of partsOf(body, id)) part.removeAttribute("data-anwyn-away");
      const home = leadOf(body, id);
      if (!home || prefersReducedMotion() || !("animate" in ghost)) {
        done();
        return;
      }
      home.setAttribute("data-anwyn-flying", "");
      const to = home.getBoundingClientRect();
      const flight = ghost.animate(
        { translate: `${to.left}px ${to.top}px`, width: `${to.width}px`, height: `${to.height}px` },
        { ...HOME, fill: "forwards" },
      );
      flight.finished.then(done, done);
    },
    drop: done,
  };
}
