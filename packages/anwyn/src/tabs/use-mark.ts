// Keeps the mark on the chosen tab: how far each of its sides is from the list's, as CSS variables.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** Puts the mark on `tab`. Returns false if it was there already. */
function place(list: HTMLElement, tab: HTMLElement): boolean {
  const sides = {
    "--anwyn-tabs-left": `${tab.offsetLeft}px`,
    "--anwyn-tabs-right": `${list.scrollWidth - tab.offsetLeft - tab.offsetWidth}px`,
  };
  const moved = Object.entries(sides).filter(([name, px]) => list.style.getPropertyValue(name) !== px);
  for (const [name, px] of moved) list.style.setProperty(name, px);
  list.setAttribute("data-anwyn-placed", "");
  return moved.length > 0;
}

/** Brings a tab to the middle of a list too narrow for all of them. */
function reveal(list: HTMLElement, tab: HTMLElement): void {
  if (list.scrollWidth <= list.clientWidth) return;
  list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
}

export function useMark(ref: RefObject<HTMLElement | null>, chosen: number, count: number): void {
  const last = useRef(chosen);

  useIsoLayoutEffect(() => {
    const list = ref.current;
    if (!list || !count) return;
    const tab = list.querySelectorAll<HTMLElement>('[role="tab"]')[chosen];

    // The side that leads is quicker than the one that follows, so the mark stretches on its way.
    if (chosen !== last.current) {
      list.setAttribute("data-anwyn-going", chosen > last.current ? "right" : "left");
      reveal(list, tab);
    }
    last.current = chosen;
    place(list, tab);

    const watch = new ResizeObserver(() => {
      // A new size isn't a journey, so the mark goes there at once.
      if (place(list, tab)) list.removeAttribute("data-anwyn-going");
    });
    watch.observe(list);
    watch.observe(tab);
    return () => watch.disconnect();
  }, [ref, chosen, count]);
}
