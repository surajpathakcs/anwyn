// The stage's keys.

import type { Point, View } from "../internal/view";

/** What a key may ask of the photo. */
export interface KeyVerbs {
  ready: () => boolean;
  view: () => View;
  zoom: (at: Point, scale: number) => void;
  /** Moves it by parts of the frame. */
  nudge: (x: number, y: number) => void;
  /** Back to the middle, at no zoom. */
  recentre: () => void;
  turn: () => void;
  hand: () => void;
  rest: () => void;
}

export function createKeys(stage: HTMLElement, photo: KeyVerbs): () => void {
  const onKey = (event: KeyboardEvent): void => {
    stage.removeAttribute("data-anwyn-pointed");
    if (!photo.ready() || event.ctrlKey || event.metaKey || event.altKey) return;
    const side = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const rise = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    const by = event.shiftKey ? 0.1 : 0.02;
    if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      photo.turn();
      return;
    }
    if (side || rise) photo.nudge(side * by, rise * by);
    else if (event.key === "+" || event.key === "=") photo.zoom({ x: 0, y: 0 }, photo.view().scale * 1.2);
    else if (event.key === "-") photo.zoom({ x: 0, y: 0 }, photo.view().scale / 1.2);
    else if (event.key === "0") photo.recentre();
    else return;
    event.preventDefault();
    photo.hand();
    photo.rest();
  };

  stage.addEventListener("keydown", onKey);
  return () => stage.removeEventListener("keydown", onKey);
}
