// Turning the page: the old one leaves the way time goes and the new one follows it in. No React.
import { prefersReducedMotion } from "../internal/media";
import { isRtl } from "./find";

/** On in time, back, or the same days seen from nearer (2) or further (-2). */
export type Way = 1 | -1 | 2 | -2;

export interface Turn {
  /** Keeps a picture of the page as it is. Call just before changing it. */
  note: (way: Way) => void;
  /** Call once it has changed. */
  update: () => void;
  dispose: () => void;
}

const LENGTH = 260;
const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

export function createTurn(frame: HTMLElement): Turn {
  let noted: { copy: HTMLElement; way: Way; scrolled: { left: number; top: number } | null } | null = null;
  let leaving: HTMLElement | null = null;
  let entering: Animation | null = null;

  const clear = (): void => {
    leaving?.remove();
    leaving = null;
  };

  return {
    note(way) {
      const page = frame.querySelector<HTMLElement>("[data-page]");
      if (!page || !("animate" in page) || prefersReducedMotion()) return;
      const copy = page.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.setAttribute("data-anwyn-leaving", "");
      for (const el of [copy, ...copy.querySelectorAll("[id], [data-stop], [data-part]")])
        for (const name of ["id", "role", "data-page", "data-stop", "data-part", "data-id"]) el.removeAttribute(name);
      const scroller = page.querySelector("[data-scroll]");
      noted = { copy, way, scrolled: scroller && { left: scroller.scrollLeft, top: scroller.scrollTop } };
    },
    update() {
      const page = frame.querySelector<HTMLElement>("[data-page]");
      if (!noted || !page) return;
      const { copy, way, scrolled } = noted;
      noted = null;
      // Pressed again on the way: it carries on from where it had got to.
      const at = entering?.playState === "running" ? getComputedStyle(page).opacity : "0";
      entering?.cancel();
      clear();
      frame.append(copy);
      leaving = copy;
      const scroller = copy.querySelector("[data-scroll]");
      if (scroller && scrolled) {
        scroller.scrollLeft = scrolled.left;
        scroller.scrollTop = scrolled.top;
      }
      const near = Math.abs(way) === 2;
      const by = way * (isRtl(frame) ? -1 : 1);
      const out = near ? { scale: way > 0 ? "1.03" : "0.97" } : { translate: `${by * -40}px 0px` };
      const into = near ? { scale: [way > 0 ? "0.97" : "1.03", "1"] } : { translate: [`${by * 48}px 0px`, "0px 0px"] };
      copy.animate({ ...out, opacity: 0 }, { duration: LENGTH / 2, easing: "ease-in", fill: "forwards" }).finished.then(
        () => {
          if (leaving === copy) clear();
        },
        () => undefined,
      );
      entering = page.animate({ ...into, opacity: [at, "1"] }, { duration: LENGTH, easing: EASE });
    },
    dispose() {
      clear();
      entering?.cancel();
    },
  };
}
