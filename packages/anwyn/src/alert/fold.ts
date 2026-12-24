// Opens a message to its height and closes it again, with its padding, its margins and the gap after it, so that what's
// below moves and never jumps. Turns back from wherever it is. No React here.
import { prefersReducedMotion } from "../internal/media";

const MEASURES = ["height", "paddingTop", "paddingBottom", "marginTop", "marginBottom", "opacity"] as const;
/** `beside` is the margin of whatever takes up the gap. */
type Shape = Record<(typeof MEASURES)[number] | "beside", string>;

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

interface Gap {
  size: number;
  /** A row of a grid can't be less than nothing, so there what's next to the message takes up the gap instead of it. */
  taker?: { el: Element; side: "marginTop" | "marginBottom" };
}

/** The room a column keeps between it and the next thing. */
function gapAfter(root: HTMLElement): Gap {
  const column = root.parentElement;
  const others = [...(column?.children ?? [])].filter((el) => {
    const { display, position } = getComputedStyle(el);
    return el !== root && display !== "none" && position !== "absolute" && position !== "fixed";
  });
  if (!column || others.length === 0) return { size: 0 };
  const { display, flexDirection, gridTemplateColumns, rowGap } = getComputedStyle(column);
  const size = parseFloat(rowGap) || 0;
  if (display.endsWith("flex")) return { size: flexDirection.startsWith("column") ? size : 0 };
  if (!display.endsWith("grid") || gridTemplateColumns.trim().includes(" ")) return { size: 0 };
  const next = others.find((el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (next) return { size, taker: { el: next, side: "marginTop" } };
  return { size, taker: { el: others[others.length - 1], side: "marginBottom" } };
}

export function createFold(root: HTMLElement): Fold {
  let move: Animation | undefined;
  let besideMove: Animation | undefined;
  let gap: Gap = { size: 0 };
  let shutting: Promise<boolean> | undefined;
  /** Its size at the last render. */
  let was: { width: number; height: string } | undefined;

  const shape = (): Shape => {
    const style = getComputedStyle(root);
    const { taker } = gap;
    return {
      ...(Object.fromEntries(MEASURES.map((name) => [name, style[name]])) as Omit<Shape, "beside">),
      beside: taker ? getComputedStyle(taker.el)[taker.side] : "0px",
    };
  };
  /** Shut, with the gap gone too. Asked for while nothing moves. */
  const nothing = (): Shape => ({
    height: "0px",
    paddingTop: "0px",
    paddingBottom: "0px",
    marginTop: "0px",
    marginBottom: gap.taker ? "0px" : `${-gap.size}px`,
    opacity: "0",
    beside: `${parseFloat(shape().beside) - gap.size}px`,
  });
  const go = (
    { beside: besideFrom, ...from }: Shape,
    { beside: besideTo, ...to }: Shape,
    timing: KeyframeAnimationOptions,
  ): Animation => {
    const held = { overflow: "clip", minHeight: "0px" };
    move = root.animate(
      [
        { ...from, ...held },
        { ...to, ...held },
      ],
      timing,
    );
    const { taker } = gap;
    besideMove?.cancel();
    besideMove =
      taker && besideFrom !== besideTo
        ? taker.el.animate([{ [taker.side]: besideFrom }, { [taker.side]: besideTo }], timing)
        : undefined;
    return move;
  };
  /** From where it is to where it belongs, and then it's the page's own again. */
  const settle = (from: Shape, duration: number): void => {
    const going = go(from, shape(), { duration, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" });
    going.finished.then(
      () => {
        if (move === going) move = undefined;
      },
      () => undefined,
    );
  };
  const rest = (): void => {
    move?.cancel();
    besideMove?.cancel();
    move = undefined;
    besideMove = undefined;
    shutting = undefined;
  };

  return {
    shut() {
      if (shutting) return shutting;
      if (prefersReducedMotion()) {
        rest();
        return (shutting = Promise.resolve(true));
      }
      if (!move) gap = gapAfter(root);
      const from = shape();
      rest();
      const going = go(from, nothing(), { duration: 260, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
      return (shutting = going.finished.then(
        () => true,
        () => false,
      ));
    },
    open() {
      if (!move) gap = gapAfter(root);
      const from = move ? shape() : nothing();
      rest();
      if (prefersReducedMotion()) return;
      settle(from, 420);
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
