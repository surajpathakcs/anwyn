// What an event is carried over: hours with a column for each day, or cells that are a day each. It says which time is
// under the pointer, and shows where something would land. Measures once, and again after scrolling. No React.
import { isRtl } from "./find";
import { columnAt } from "./move";
import { DAY, type Span } from "./stamps";

export interface Spot {
  day: number;
  /** Minutes since midnight, not rounded. 0 over cells. */
  minute: number;
}

export interface Surface {
  readonly kind: "hours" | "days";
  /** How wide a day is (px). */
  column: () => number;
  /** What's under a point in the window, or the nearest to it. */
  at: (x: number, y: number) => Spot;
  /** Whether a point is on it, or as good as. */
  holds: (x: number, y: number) => boolean;
  /** Shows where it would land, with words in it unless they're on the copy in hand. Null shows nothing. */
  show: (span: Span | null, words?: { title: string; when: string; tone: string }) => void;
  /** Call when something moved it. */
  measure: () => void;
}

/** How far outside still counts (px). */
const NEAR = 32;
const near = (box: DOMRect, x: number, y: number): boolean =>
  x > box.left - NEAR && x < box.right + NEAR && y > box.top - NEAR && y < box.bottom + NEAR;

function hoursSurface(area: HTMLElement, scroller: HTMLElement): Surface {
  const days = (area.dataset.days ?? "").split(" ").map(Number);
  const [open, shut] = (area.dataset.hours ?? "0 24").split(" ").map(Number);
  const slots = Array.from(area.querySelectorAll<HTMLElement>("[data-slot]"));
  const rtl = isRtl(area);
  let box = area.getBoundingClientRect();
  let view = scroller.getBoundingClientRect();
  return {
    kind: "hours",
    column: () => box.width / days.length,
    at: (x, y) => ({
      day: days[columnAt(x, box.left, box.width || 1, days.length, rtl)],
      minute: open * 60 + ((y - box.top) / (box.height || 1)) * (shut - open) * 60,
    }),
    holds: (x, y) => near(view, x, y),
    show(span, words) {
      let first = true;
      days.forEach((day, i) => {
        const slot = slots[i];
        const from = span ? Math.max(span.start, day * DAY + open * 60) : 0;
        const to = span ? Math.min(span.end, day * DAY + shut * 60) : 0;
        slot.toggleAttribute("data-anwyn-on", to > from);
        slot.toggleAttribute("data-anwyn-drawn", words !== undefined);
        if (to <= from) return;
        slot.style.setProperty("--t", String((from - day * DAY) / 60 - open));
        slot.style.setProperty("--h", String((to - from) / 60));
        slot.dataset.tone = words?.tone ?? "neutral";
        const [title, when] = slot.children;
        title.textContent = first && words ? words.title : "";
        when.textContent = first && words ? words.when : "";
        first = false;
      });
    },
    measure() {
      box = area.getBoundingClientRect();
      view = scroller.getBoundingClientRect();
    },
  };
}

function daysSurface(area: HTMLElement): Surface {
  const cells = Array.from(area.querySelectorAll<HTMLElement>("[data-cell]"), (el) => ({
    el,
    day: Number(el.dataset.cell),
    box: el.getBoundingClientRect(),
  }));
  let view = area.getBoundingClientRect();
  const off = (at: number, from: number, to: number): number => Math.max(from - at, at - to, 0);
  return {
    kind: "days",
    column: () => cells[0].box.width,
    at(x, y) {
      const away = ({ box }: (typeof cells)[number]): number =>
        off(y, box.top, box.bottom) * 1000 + off(x, box.left, box.right);
      return { day: cells.reduce((best, cell) => (away(cell) < away(best) ? cell : best)).day, minute: 0 };
    },
    holds: (x, y) => near(view, x, y),
    show(span) {
      for (const { el, day } of cells)
        el.toggleAttribute("data-anwyn-over", span !== null && span.start < (day + 1) * DAY && span.end > day * DAY);
    },
    measure() {
      view = area.getBoundingClientRect();
      for (const cell of cells) cell.box = cell.el.getBoundingClientRect();
    },
  };
}

export const surfaceOf = (area: HTMLElement): Surface =>
  area.dataset.area === "hours"
    ? hoursSurface(area, area.closest<HTMLElement>("[data-scroll]") ?? area)
    : daysSurface(area);
