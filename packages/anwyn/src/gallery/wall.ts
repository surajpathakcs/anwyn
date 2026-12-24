// Puts the tiles where the maths says. CSS transitions do the travelling, so a change of mind goes on from where
// things are. No React here.
import type { Box } from "../internal/box";
import { columns, rows } from "./pack";

/** A little longer than the travel and its longest wait. */
const SETTLED = 700;
const WAIT_STEP = 12;
const WAIT_MOST = 120;

export interface Plan {
  layout: "rows" | "columns";
  size: number;
  gap: number;
  /** Captions sit under their photos. */
  below: boolean;
}
export interface Memory {
  width: number;
  moved: number;
  /** Where each photo on show is, in their order. */
  boxes: Box[];
}

export const createMemory = (): Memory => ({ width: 0, moved: -Infinity, boxes: [] });

function put(tile: HTMLElement, box: Box, rtl: boolean): void {
  tile.style.translate = `${String(rtl ? -box.left : box.left)}px ${String(box.top)}px`;
  tile.style.width = `${String(box.width)}px`;
  tile.style.height = `${String(box.height)}px`;
}

export function lay(wall: HTMLElement, width: number, plan: Plan, memory: Memory): void {
  // Not on show, such as inside a closed tab: the flex wall stays until there's a width.
  if (width <= 0) return;
  const tiles = [...wall.querySelectorAll<HTMLElement>(":scope > .anwyn-gallery-tile")];
  const on = tiles.filter((tile) => !tile.hasAttribute("data-anwyn-off"));
  const caption = plan.below ? wall.querySelector<HTMLElement>("figcaption") : null;
  const pack = plan.layout === "columns" ? columns : rows;
  const { boxes, height } = pack(
    on.map((tile) => Number(tile.dataset.anwynRatio)),
    width,
    { size: plan.size, gap: plan.gap, below: caption?.offsetHeight ?? 0 },
  );
  // A new width isn't a journey.
  const still = !wall.hasAttribute("data-anwyn-placed") || width !== memory.width;
  const rtl = getComputedStyle(wall).direction === "rtl";
  const now = performance.now();
  // Already on the move: no waiting in turn, or they'd stop before turning.
  const midway = now - memory.moved < SETTLED;
  const coming: HTMLElement[] = [];
  let moved = false;

  if (still) wall.setAttribute("data-anwyn-still", "");
  wall.setAttribute("data-anwyn-placed", "");
  wall.style.height = `${String(height)}px`;
  for (const tile of tiles) {
    const at = on.indexOf(tile);
    const gone = tile.hasAttribute("data-anwyn-gone");
    tile.removeAttribute("data-anwyn-jump");
    if (at < 0) {
      moved ||= !gone;
      tile.setAttribute("data-anwyn-gone", "");
      continue;
    }
    const box = boxes[at];
    const before = tile.style.translate + tile.style.width + tile.style.height;
    // One that can't be seen needn't travel: it appears where it belongs.
    const unseen = gone && getComputedStyle(tile).visibility === "hidden";
    const fresh = before === "" && !still;
    if (!still && (unseen || fresh)) tile.setAttribute("data-anwyn-jump", "");
    tile.style.setProperty("--anwyn-gallery-wait", `${String(midway ? 0 : Math.min(WAIT_MOST, at * WAIT_STEP))}ms`);
    put(tile, box, rtl);
    moved ||= gone || before !== tile.style.translate + tile.style.width + tile.style.height;
    if (fresh) {
      tile.setAttribute("data-anwyn-gone", "");
      coming.push(tile);
    } else tile.removeAttribute("data-anwyn-gone");
    if (box.top === 0) tile.querySelector("img")?.setAttribute("loading", "eager");
  }
  if (still || coming.length) wall.getBoundingClientRect();
  for (const tile of coming) tile.removeAttribute("data-anwyn-gone");
  wall.removeAttribute("data-anwyn-still");
  if (moved && !still) memory.moved = now;
  memory.width = width;
  memory.boxes = boxes;
}
