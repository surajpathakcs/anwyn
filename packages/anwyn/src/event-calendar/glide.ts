// Events that changed place go there from where they were, and new ones appear. No React.
import { prefersReducedMotion } from "../internal/media";
import { isRtl } from "./find";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const GLIDE = "anwyn-cal-glide";
const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

export interface Glide {
  /**
   * Call after each change. In the same `scope` everything glides from where it was; a new one is a new page. The
   * event `except` is brought by hand.
   */
  update: (scope: string, except: string | null) => void;
}

export function createGlide(body: HTMLElement): Glide {
  let seen = new Map<string, Box>();
  let last = "";

  const boxes = (): Map<HTMLElement, Box> => {
    const out = new Map<HTMLElement, Box>();
    const rtl = isRtl(body);
    for (const area of body.querySelectorAll<HTMLElement>("[data-area]")) {
      const from = area.getBoundingClientRect();
      for (const el of area.querySelectorAll<HTMLElement>("[data-part]")) {
        const { left, right, top, width, height } = el.getBoundingClientRect();
        out.set(el, { x: rtl ? right - from.right : left - from.left, y: top - from.top, width, height });
      }
    }
    return out;
  };

  return {
    update(scope, except) {
      const turned = scope !== last;
      last = scope;
      const moving = new Map<HTMLElement, Animation>();
      for (const el of body.querySelectorAll<HTMLElement>("[data-part]"))
        for (const one of "getAnimations" in el ? el.getAnimations() : []) if (one.id === GLIDE) moving.set(el, one);
      // How far each still was from its place, when it's caught on the way.
      const caught = moving.size > 0 ? boxes() : null;
      for (const one of moving.values()) one.cancel();
      const now = boxes();
      const was = seen;
      seen = new Map([...now].map(([el, box]) => [el.dataset.part ?? "", box]));
      if (turned || prefersReducedMotion()) return;

      for (const [el, box] of now) {
        if (el.dataset.id === except || !("animate" in el)) continue;
        const before = was.get(el.dataset.part ?? "");
        if (!before) {
          el.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease" });
          continue;
        }
        const late = moving.has(el) ? caught?.get(el) : undefined;
        const off = (side: keyof Box): number => before[side] + (late ? late[side] - box[side] : 0);
        const [x, y, width, height] = [off("x"), off("y"), off("width"), off("height")];
        const still = [x - box.x, y - box.y, width - box.width, height - box.height].every((by) => Math.abs(by) < 0.5);
        if (still) continue;
        const move = el.animate(
          {
            translate: [`${x - box.x}px ${y - box.y}px`, "0px 0px"],
            width: [`${width}px`, `${box.width}px`],
            height: [`${height}px`, `${box.height}px`],
          },
          { duration: 260, easing: EASE },
        );
        move.id = GLIDE;
      }
    },
  };
}
