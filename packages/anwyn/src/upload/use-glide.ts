import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import type { Point } from "./use-drop";

const CURVE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

/** New tiles rise from where the files were let go; the others glide to close or open gaps. */
export function useGlide(list: RefObject<HTMLUListElement | null>, from: RefObject<Point | null>, ids: string): void {
  const places = useRef(new Map<string, Point>());
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const before = places.current;
    const after = new Map<string, Point>();
    const still = prefersReducedMotion() || !("animate" in el);
    let order = 0;
    for (const tile of Array.from(el.children) as HTMLElement[]) {
      const id = tile.dataset.id ?? "";
      const at = { x: tile.offsetLeft, y: tile.offsetTop };
      after.set(id, at);
      if (still) continue;
      const was = before.get(id);
      if (was) {
        const x = was.x - at.x;
        const y = was.y - at.y;
        if (x || y) tile.animate({ translate: [`${x}px ${y}px`, "0px 0px"] }, { duration: 460, easing: CURVE });
        continue;
      }
      const box = tile.getBoundingClientRect();
      const point = from.current;
      const x = point ? (point.x - box.left - box.width / 2) * 0.5 : 0;
      const y = point ? (point.y - box.top - box.height / 2) * 0.5 : 12;
      const delay = Math.min(order++, 6) * 45;
      tile.animate(
        { opacity: [0, 1], scale: ["0.96", "1"], translate: [`${x}px ${y}px`, "0px 0px"] },
        { duration: 520, delay, easing: CURVE, fill: "backwards" },
      );
      if (tile.dataset.status === "refused") {
        // A shake of the head, once it has arrived.
        tile.animate(
          { transform: [0, -7, 6, -4, 2, 0].map((by) => `translateX(${by}px)`) },
          { duration: 460, delay: delay + 200 },
        );
      }
    }
    places.current = after;
  }, [list, from, ids]);
}
