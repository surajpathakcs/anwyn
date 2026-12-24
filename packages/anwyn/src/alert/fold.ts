// Opens a message to its height and closes it again, with its padding, its margins and the gap beside it, so that what's
// below moves and never jumps. Turns back from wherever it is. No React here.
import { prefersReducedMotion } from "../internal/media";
import { joinColumn, leaveColumn } from "./column";

const MEASURES = ["height", "paddingTop", "paddingBottom", "opacity"] as const;
type Shape = Record<(typeof MEASURES)[number], string>;

const NOTHING: Shape = { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: "0" };

export interface Fold {
  /** Resolves true once it's shut, false if it was opened again first. */
  shut: () => Promise<boolean>;
  /** Opens it, from nothing or from where it had got to. */
  open: () => void;
  /** After a render while it's open: if the words are others now, the height goes to theirs. */
  drawn: () => void;
  /** Lets go of it, when it's hidden. */
  rest: () => void;
  /** Lets go of what was beside it, if it was taken out of the page. */
  left: () => void;
}

export function createFold(root: HTMLElement): Fold {
  let move: Animation | undefined;
  let shutting: Promise<boolean> | undefined;
  /** How much of it is there, from 0 to 1. */
  let there = (): number => 1;
  /** Its size at the last render. */
  let was: { width: number; height: string } | undefined;

  const shape = (): Shape => {
    const style = getComputedStyle(root);
    return Object.fromEntries(MEASURES.map((name) => [name, style[name]])) as Shape;
  };
  const go = (from: Shape, to: Shape, timing: KeyframeAnimationOptions): Animation => {
    const held = { overflow: "clip", minHeight: "0px" };
    return (move = root.animate(
      [
        { ...from, ...held },
        { ...to, ...held },
      ],
      timing,
    ));
  };
  /** Its margins and the gap go along with it. */
  const along = (going: Animation, from: number, to: number): void => {
    there = () => from + (to - from) * (going.effect?.getComputedTiming().progress ?? 1);
    joinColumn(root, there);
  };
  const stop = (): void => {
    move?.cancel();
    move = undefined;
    shutting = undefined;
  };
  const rest = (): void => {
    stop();
    there = () => 1;
    leaveColumn(root);
  };
  /** From where it is to where it belongs, and then it's the page's own again. */
  const settle = (from: Shape, duration: number): Animation => {
    const going = go(from, shape(), { duration, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" });
    going.finished.then(
      () => {
        if (move === going) rest();
      },
      () => undefined,
    );
    return going;
  };

  return {
    shut() {
      if (shutting) return shutting;
      if (prefersReducedMotion()) {
        rest();
        return (shutting = Promise.resolve(true));
      }
      const from = shape();
      const part = there();
      stop();
      const going = go(from, NOTHING, { duration: 260, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
      along(going, part, 0);
      return (shutting = going.finished.then(
        () => true,
        () => false,
      ));
    },
    open() {
      const from = move ? shape() : NOTHING;
      const part = move ? there() : 0;
      stop();
      if (prefersReducedMotion()) {
        rest();
        return;
      }
      along(settle(from, 420), part, 1);
    },
    drawn() {
      if (move) {
        was = undefined;
        return;
      }
      const width = root.offsetWidth;
      const now = shape();
      // Not when it's the page that got wider or narrower.
      if (was?.width === width && was.height !== now.height && !prefersReducedMotion())
        settle({ ...now, height: was.height }, 320);
      was = { width, height: now.height };
    },
    rest,
    left() {
      // A moment later, since StrictMode only pretends to take it out.
      queueMicrotask(() => {
        if (!root.isConnected) rest();
      });
    },
  };
}
