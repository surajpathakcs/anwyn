// How tags come, go and make room. DOM and WAAPI, no React.
import { prefersReducedMotion } from "../internal/media";

const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

export interface Motion {
  /** Call it after every render: what has moved since the last one glides there, if tags came or went. */
  settle: () => void;
  /** Keeps a likeness of a tag that is about to go, to fade where it stood. */
  hold: (id: number) => void;
  /** The tag says that it's here already. */
  nod: (id: number) => void;
  stop: () => void;
}

/** `box` holds the tags, each with its id in data-anwyn-id, and the line of typing. `past` is for what's leaving. */
export function createMotion(box: HTMLElement, past: HTMLElement): Motion {
  let spots = new Map<string, { x: number; y: number }>();
  let width = 0;
  let height = 0;
  let held: { id: string; copy: HTMLElement } | null = null;
  let grow: Animation | null = null;

  const things = (): HTMLElement[] => [...box.querySelectorAll<HTMLElement>("[data-anwyn-id]")];
  const find = (id: string): HTMLElement | undefined => things().find((el) => el.dataset.anwynId === id);
  const move = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): Animation =>
    el.animate(frames, { easing: EASE, ...options });

  const glide = (el: HTMLElement, x: number, y: number): void => {
    // Added to whatever glide is still going on, so a new one never starts with a jump.
    if (x || y) move(el, [{ translate: `${x}px ${y}px` }, { translate: "0 0" }], { duration: 320, composite: "add" });
  };
  const arrive = (el: HTMLElement): void => {
    // The words stand where they were typed. Only what's around them is new.
    move(el, [{ backgroundColor: "transparent", offset: 0 }], { duration: 260 });
    const cross = el.querySelector(".anwyn-tag-cross");
    if (cross) move(cross, [{ opacity: 0, offset: 0 }], { duration: 260 });
  };
  const leave = (copy: HTMLElement): void => {
    past.append(copy);
    const drop = (): void => copy.remove();
    move(copy, [{ opacity: 1 }, { opacity: 0, scale: "0.85" }], { duration: 130, fill: "forwards" }).finished.then(
      drop,
      drop,
    );
  };

  const resize = (from: number): void => {
    grow?.cancel();
    grow = null;
    const to = box.offsetHeight;
    height = to;
    if (!from || from === to || prefersReducedMotion()) return;
    const mine = move(box, [{ height: `${from}px` }, { height: `${to}px` }], { duration: 260 });
    grow = mine;
    const done = (): void => {
      if (grow === mine) grow = null;
    };
    mine.finished.then(done, done);
  };

  return {
    settle: () => {
      const now = things();
      const was = spots;
      const isResized = box.clientWidth !== width;
      width = box.clientWidth;
      spots = new Map(now.map((el) => [el.dataset.anwynId ?? "", { x: el.offsetLeft, y: el.offsetTop }]));
      const isNew = [...spots.keys()].some((id) => !was.has(id));
      const isLess = [...was.keys()].some((id) => !spots.has(id));
      const copy = held && !spots.has(held.id) ? held.copy : null;
      held = null;
      if (isResized || !(isNew || isLess)) {
        if (!grow) height = box.offsetHeight;
        return;
      }
      resize(grow ? box.offsetHeight : height);
      if (prefersReducedMotion()) return;
      if (copy) leave(copy);
      for (const el of now) {
        const id = el.dataset.anwynId ?? "";
        const from = was.get(id);
        const to = spots.get(id);
        if (!from || !to) arrive(el);
        // The line stands after the words just typed, and the caret with it: only a gap that closes moves it.
        else if (id !== "line" || !isNew) glide(el, from.x - to.x, from.y - to.y);
      }
    },
    hold: (id) => {
      const el = find(String(id));
      if (!el || prefersReducedMotion()) return;
      const copy = el.cloneNode(true) as HTMLElement;
      delete copy.dataset.anwynId;
      Object.assign(copy.style, {
        position: "absolute",
        left: `${el.offsetLeft}px`,
        top: `${el.offsetTop}px`,
        width: `${el.offsetWidth}px`,
        height: `${el.offsetHeight}px`,
      });
      held = { id: String(id), copy };
    },
    nod: (id) => {
      const el = find(String(id));
      if (!el) return;
      if (prefersReducedMotion()) move(el, [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }], { duration: 240 });
      else {
        const nod = [{ translate: "0 0" }, { translate: "0 3px" }, { translate: "0 -1px" }, { translate: "0 0" }];
        move(el, nod, { duration: 360, composite: "add", easing: "ease-in-out" });
      }
    },
    stop: () => {
      grow?.cancel();
      past.replaceChildren();
    },
  };
}
