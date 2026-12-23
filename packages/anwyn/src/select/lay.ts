// Lays the open list over its button. DOM, no React.
import { place } from "./place";

/** What the list takes from the button, so that a className there reaches it too. */
const SHARED = [
  "--anwyn-select-colour",
  "--anwyn-select-quiet",
  "--anwyn-select-bed",
  "--anwyn-select-paper",
  "--anwyn-select-radius",
  "font-family",
  "font-size",
  "font-weight",
  "letter-spacing",
];
const FACE = ".anwyn-select-face";

const middle = (rect: DOMRect): number => rect.top + rect.height / 2;

/** Gives the list the button's own type and colours. */
export function dress(pop: HTMLElement, button: HTMLElement): void {
  const look = getComputedStyle(button);
  for (const name of SHARED) pop.style.setProperty(name, look.getPropertyValue(name));
}

/** Puts `row`'s words over the button's. `list` is what scrolls inside `pop`. */
export function lay(pop: HTMLElement, list: HTMLElement, button: HTMLElement, row: HTMLElement | null): void {
  const over = button.getBoundingClientRect();
  pop.style.minWidth = `${over.width}px`;
  list.style.maxHeight = "";

  const box = pop.getBoundingClientRect();
  const from = (button.querySelector(FACE) ?? button).getBoundingClientRect();
  const to = (row?.querySelector(FACE) ?? pop).getBoundingClientRect();
  const side = getComputedStyle(button).direction === "rtl" ? "right" : "left";
  const at = place({
    view: { width: document.documentElement.clientWidth, height: window.innerHeight },
    list: box,
    left: from[side] - (to[side] - box.left),
    button: middle(over),
    row: row ? middle(row.getBoundingClientRect()) - box.top : 0,
  });
  pop.style.left = `${at.left}px`;
  pop.style.top = `${at.top}px`;
  list.style.maxHeight = `${at.height}px`;
  list.scrollTop = at.scroll;
}

/** Tells the stylesheet where the button is within the list: what the list is cut to when folded. */
export function measureFold(pop: HTMLElement, button: HTMLElement): void {
  const box = pop.getBoundingClientRect();
  const to = button.getBoundingClientRect();
  const cut = [to.top - box.top, box.right - to.right, box.bottom - to.bottom, to.left - box.left];
  pop.style.setProperty("--anwyn-select-fold", cut.map((side) => `${side}px`).join(" "));
  pop.style.setProperty("--anwyn-select-fold-radius", getComputedStyle(button).borderTopLeftRadius || "0px");
}

/** Cuts the list to the button, at once ("start") or on its way out ("leaving"), or uncovers it (null). */
export function setFold(pop: HTMLElement, fold: "start" | "leaving" | null): void {
  // Asking for the style makes the browser take in the last one, so there's something to move from.
  getComputedStyle(pop).getPropertyValue("clip-path");
  if (fold === null) delete pop.dataset.fold;
  else pop.dataset.fold = fold;
}
