// Bringing a day, an hour or an element into sight. No React.
import { isRtl } from "./find";

const canvasIn = (scroller: Element): HTMLElement | null => scroller.querySelector<HTMLElement>('[data-area="hours"]');

/** How far down `hour` is (px), under the days' names. */
export function hourTop(scroller: Element, hour: number): number {
  const canvas = canvasIn(scroller);
  if (!canvas) return 0;
  const [open, shut] = (canvas.dataset.hours ?? "0 24").split(" ").map(Number);
  return Math.max(0, hour - open) * (canvas.offsetHeight / (shut - open));
}

/** How far sideways `day` is, where the days have no room beside each other. Null when there's nothing to scroll. */
export function dayLeft(scroller: Element, day: number): number | null {
  const canvas = canvasIn(scroller);
  const days = (canvas?.dataset.days ?? "").split(" ").map(Number);
  const column = days.indexOf(day);
  if (!canvas || column < 0 || scroller.scrollWidth <= scroller.clientWidth + 1) return null;
  return (isRtl(scroller) ? -1 : 1) * column * (canvas.offsetWidth / days.length);
}

/** Brings it out from under the days' names, which stay at the top. */
export function reveal(el: HTMLElement): void {
  const scroller = el.closest<HTMLElement>("[data-scroll]");
  const head = scroller?.querySelector<HTMLElement>("[data-head]");
  if (scroller && head && !head.contains(el)) scroller.style.scrollPaddingTop = `${head.offsetHeight + 8}px`;
  if ("scrollIntoView" in el) el.scrollIntoView({ block: "nearest", inline: "nearest" });
}
