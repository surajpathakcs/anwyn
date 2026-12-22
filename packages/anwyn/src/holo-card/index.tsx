"use client";

import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";

/*
 * Holographic trading cards. Three pieces, none with any content of its own:
 *
 * - HoloCard: the card. Tilts toward the pointer, with a rainbow foil and a glare that follow it,
 *   a thin foil edge and a sheen that drifts on its own. Whatever you put inside is the card's face.
 * - HoloScreen: an optional panel for the face: a drifting gradient seen through a grid of
 *   squares, with anything you put on it (an icon, a glyph, a number) made of squares too.
 * - HoloHand: a hand of cards. Fanned and dealt in from a deck on wide screens, a row to swipe
 *   through on narrow ones. Hovering a card lifts it clear of the others; clicking it holds it up
 *   in the middle of the screen, turning over once on the way, until you put it back.
 *
 * Import the styles once: `import "anwyn/holo-card.css"`.
 */

/** The foil's colours as one repeating stripe, the first colour again at the end so it wraps without a seam. */
function foil(colours: string[]) {
  const step = 25 / colours.length;
  const stops = colours.map((c, i) => `${c} ${(i * step).toFixed(2)}%`);
  return `repeating-linear-gradient(115deg, ${stops.join(", ")}, ${colours[0]} 25%)`;
}

export interface HoloCardProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The card's face: anything. It's laid out as a column, so one part can take the space left over with `flex: 1`. */
  children?: ReactNode;
  /** The card's name. In a HoloHand, screen readers announce it when the card is held up. */
  label?: string;
  /** The foil's colours, as any CSS colours, at least two. Default: orange, pink, violet, blue and cream. */
  palette?: readonly string[];
  /** How far it tilts toward the pointer, in degrees, or false to keep it flat (the foil still follows the pointer). Default 11. */
  tilt?: number | false;
}

/**
 * A holographic card with your content on its face. Size it with `font-size`: everything on it
 * is in em, 25em × 35em. Or set `--anwyn-hc-width`.
 */
export function HoloCard({
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the label is read by HoloHand from this element's props; it must not reach the DOM
  label: _label,
  palette,
  tilt = 11,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: HoloCardProps) {
  const colours = palette && palette.length >= 2 ? palette : null;
  const max = tilt === false ? 0 : tilt;
  // The latest pointer position is written to the card once per frame, however many events came in.
  const latest = useRef<{ el: HTMLElement; x: number; y: number; max: number } | null>(null);
  const frame = useRef(0);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const write = useCallback(() => {
    frame.current = 0;
    const at = latest.current;
    if (!at) return;
    const { el, x, y } = at;
    el.style.setProperty("--anwyn-hc-mx", `${x * 100}%`);
    el.style.setProperty("--anwyn-hc-my", `${y * 100}%`);
    el.style.setProperty("--anwyn-hc-rx", `${(x - 0.5) * 2 * at.max}deg`);
    el.style.setProperty("--anwyn-hc-ry", `${(0.5 - y) * 2 * at.max}deg`);
    el.style.setProperty("--anwyn-hc-o", "1");
  }, []);

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (e.defaultPrevented) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    latest.current = { el, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, max };
    if (!frame.current) frame.current = requestAnimationFrame(write);
  };

  const leave = (e: ReactPointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    if (e.defaultPrevented) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    latest.current = null;
    const el = e.currentTarget;
    for (const k of ["--anwyn-hc-mx", "--anwyn-hc-my", "--anwyn-hc-rx", "--anwyn-hc-ry", "--anwyn-hc-o"]) {
      el.style.removeProperty(k);
    }
  };

  return (
    <div
      {...rest}
      className={cx("anwyn-hc", className)}
      style={{ ...(colours && { "--anwyn-hc-foil": foil([...colours]) }), ...style }}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div className="anwyn-hc-card">
        <div className="anwyn-hc-sheen" aria-hidden />
        <div className="anwyn-hc-face">{children}</div>
        <div className="anwyn-hc-holo" aria-hidden />
        <div className="anwyn-hc-glare" aria-hidden />
      </div>
    </div>
  );
}

export interface HoloScreenProps extends ComponentPropsWithRef<"div"> {
  /** What shows through the squares: any CSS background. Default: a violet-to-pink gradient with a peach glow. */
  background?: string;
}

/** A panel of small squares for a card's face, with a gradient drifting behind it. Whatever you put on it sits in the middle. */
export function HoloScreen({ background, children, className, style, ...rest }: HoloScreenProps) {
  return (
    <div
      {...rest}
      className={cx("anwyn-hc-screen", className)}
      style={{ ...(background && { "--anwyn-hc-art": background }), ...style }}
    >
      <div className="anwyn-hc-screen-content">{children}</div>
    </div>
  );
}

// Must match the stylesheet: at this width and up the hand is fanned, below it it's a row.
const FANNED = "(min-width: 1024px)";

interface HeldCard {
  index: number;
  from: HTMLElement;
}

// Variables the overlay copies from the hand, because it is drawn outside it.
const CARRIED = ["--anwyn-hh-backdrop", "--anwyn-hh-z", "--anwyn-hh-hint"];
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A card held up to look at. It flies out of the hand to the middle, turning over once, and
 * floats there; when let go it turns back over and lands in its place, all in one movement.
 * Only the backdrop fades; the card never does, and its place in the hand reappears under it.
 */
function Held({
  card,
  label,
  hint,
  hand,
  from,
  onLeave,
  onClose,
}: {
  card: ReactNode;
  label: string;
  hint: ReactNode;
  hand: RefObject<HTMLElement | null>;
  from: HTMLElement;
  onLeave: () => void;
  onClose: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const alive = useRef(false);
  const frameIds = useRef<number[]>([]);
  const flying = useRef<Animation | null>(null);
  const [leaving, setLeaving] = useState(false);

  const flight = useCallback(
    (back: boolean) => {
      const el = cardRef.current;
      if (!el) return null;
      const a = from.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      // Where the slot sits right now: in the fan it is turned and maybe lifted; in the row it is neither.
      const fanned = window.matchMedia(FANNED).matches;
      const look = getComputedStyle(from);
      const rot = fanned ? look.getPropertyValue("--anwyn-hh-rot").trim() || "0deg" : "0deg";
      const lift = fanned ? parseFloat(look.getPropertyValue("--anwyn-hh-s")) || 1 : 1;
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const inHand = `perspective(1400px) translate(${dx}px, ${dy}px) rotate(${rot}) scale(${(from.offsetWidth * lift) / el.offsetWidth}) rotateY(0deg)`;
      const middle = "perspective(1400px) translate(0px, 0px) rotate(0deg) scale(1) rotateY(360deg)";
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return el.animate(back ? [{ transform: middle }, { transform: inHand }] : [{ transform: inHand }, { transform: middle }], {
        duration: still ? 0 : back ? 900 : 950,
        easing: back ? "cubic-bezier(0.65, 0, 0.35, 1)" : "cubic-bezier(0.2, 0.8, 0.2, 1)",
        fill: "forwards",
      });
    },
    [from],
  );

  useLayoutEffect(() => {
    // The overlay is drawn at the end of the page, outside the hand, so it carries the hand's
    // backdrop, hint and stacking settings with it.
    const overlay = overlayRef.current;
    if (hand.current && overlay) {
      const look = getComputedStyle(hand.current);
      for (const name of CARRIED) {
        const value = look.getPropertyValue(name).trim();
        if (value) overlay.style.setProperty(name, value);
      }
    }
    flying.current = flight(false);
    cardRef.current?.focus({ preventScroll: true });
  }, [flight, hand]);

  // Nothing may run after the card is gone: pending frames and the flight are cancelled, and
  // onClose never fires late.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      for (const id of frameIds.current) cancelAnimationFrame(id);
      frameIds.current = [];
      flying.current?.cancel();
      flying.current = null;
    };
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setLeaving(true);
    // The hand opens a gap for it and its slot settles; measure where to land once that's laid out.
    onLeave();
    // The hand gives focus back to the card's place once it's showing again.
    const done = () => {
      if (alive.current) onClose();
    };
    const outer = requestAnimationFrame(() => {
      const inner = requestAnimationFrame(() => {
        const anim = flight(true);
        flying.current = anim;
        if (anim) void anim.finished.then(done, done);
        else done();
      });
      frameIds.current.push(inner);
    });
    frameIds.current.push(outer);
  }, [flight, onClose, onLeave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const root = document.documentElement;
    const before = root.style.overflow;
    const gutter = root.style.scrollbarGutter;
    root.style.overflow = "hidden";
    // Locking the scroll removes the scrollbar; keep its space so the page doesn't shift.
    if (getComputedStyle(root).scrollbarGutter === "auto") root.style.scrollbarGutter = "stable";
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = before;
      root.style.scrollbarGutter = gutter;
    };
  }, [close]);

  // Tab stays inside the dialog: from the last stop it wraps to the first, and back.
  const contain = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const overlay = overlayRef.current;
    const card = cardRef.current;
    if (!overlay || !card) return;
    const stops = [card, ...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = stops[0];
    const last = stops[stops.length - 1];
    const at = document.activeElement;
    const inside = at instanceof HTMLElement && stops.includes(at);
    if (e.shiftKey ? at === first || !inside : at === last || !inside) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus({ preventScroll: true });
    }
  };

  return createPortal(
    <div
      ref={overlayRef}
      className={cx("anwyn-hh-overlay", leaving && "anwyn-hh-landing")}
      onClick={close}
      onKeyDown={contain}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-lenis-prevent
    >
      <div className={cx("anwyn-hh-backdrop", leaving && "anwyn-hh-closing")} />
      <div ref={cardRef} className="anwyn-hh-held" tabIndex={-1}>
        <div className="anwyn-hh-float">{card}</div>
      </div>
      {hint !== false && hint !== null && (
        <p className={cx("anwyn-hh-hint", leaving && "anwyn-hh-closing")}>{hint}</p>
      )}
    </div>,
    document.body,
  );
}

export interface HoloHandProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The cards, usually HoloCards. Give each a `key`, and a `label` for screen readers. */
  children: ReactNode;
  /** Shown under a card while it's held up, or false for nothing. Default "Click anywhere or press Esc to put it back". */
  hint?: ReactNode | false;
  /** The accessible name of the hand. Default "Cards". */
  label?: string;
}

/**
 * A hand of cards: fanned on wide screens and dealt in from a deck when it scrolls into view, a
 * row to swipe through on narrow ones. Hover a card to lift it clear; click it, or press Enter,
 * to hold it up; click anywhere or press Esc to put it back.
 */
export function HoloHand({
  children,
  hint = "Click anywhere or press Esc to put it back",
  label = "Cards",
  className,
  style,
  ref,
  onPointerLeave,
  ...rest
}: HoloHandProps) {
  const cards = Children.toArray(children);
  const n = cards.length;
  const handRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRefs(handRef, ref);
  const settle = useRef(0);
  const [dealt, setDealt] = useState(false);
  const [settled, setSettled] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [held, setHeld] = useState<HeldCard | null>(null);
  const [parting, setParting] = useState<number | null>(null); // the hand opens a gap here for a card coming back

  const nameOf = (i: number) => {
    const card = cards[i];
    const named = isValidElement<{ label?: unknown }>(card) && typeof card.props.label === "string" ? card.props.label : "";
    return named || `Card ${i + 1} of ${n}`;
  };

  // A held card on its way back: clear the way, and settle its (hidden) slot so it can be measured.
  const makeRoom = useCallback(() => {
    setHovered(null);
    setParting(held?.index ?? null);
  }, [held]);

  // Landed: show its slot in place, then let the neighbours close back in, the right one over it
  // and the left one under, as the fan is stacked.
  const returnTo = useRef<HTMLElement | null>(null);
  const landed = useCallback(() => {
    returnTo.current = held?.from ?? null;
    setHeld(null);
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      setParting(null);
    }, 60);
  }, [held]);

  useEffect(
    () => () => {
      clearTimeout(settle.current);
    },
    [],
  );

  // Focus goes back to the card's place in the hand, now that it's visible again (a hidden
  // element can't take focus, so this waits until the slot is shown).
  useEffect(() => {
    if (held || !returnTo.current) return;
    returnTo.current.focus({ preventScroll: true });
    returnTo.current = null;
  }, [held]);

  // Deal the hand once it scrolls into view.
  useEffect(() => {
    const hand = handRef.current;
    if (!hand) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setDealt(true);
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(hand);
    return () => io.disconnect();
  }, []);

  // Cards are dealt one after another; once they're all down, they move without delay.
  useEffect(() => {
    if (!dealt) return;
    const timer = setTimeout(() => setSettled(true), n * 90 + 800);
    return () => clearTimeout(timer);
  }, [dealt, n]);

  // The fan keeps the same overall width and curve however many cards are in it: six cards sit
  // 15em apart, more sit closer together.
  const step = n > 1 ? Math.min(15, 75 / (n - 1)) : 15;

  /**
   * Where card i sits in the fan. Each card lies over the ones to its left and under the ones to
   * its right, and keeps that order: a hovered card doesn't jump to the top. Instead the cards
   * over it (to its right) slide clear, bunching up a little, and the ones under it shift aside
   * a touch, so it rises into open space without passing through anything. While a card comes
   * back from being held, the ones either side slide clear of where it will land.
   */
  const fan = (i: number): CSSProperties => {
    const o = i - (n - 1) / 2;
    const u = (o * step) / 15;
    let x = o * step;
    let y = u * u * 0.7;
    let rot = u * 5;
    let s = 1;
    if (parting !== null) {
      if (i !== parting) x += Math.sign(i - parting) * 11.5;
    } else if (hovered !== null && i === hovered) {
      y -= 3.5;
      rot = 0;
      s = 1.05;
    } else if (hovered !== null && i > hovered) {
      const next = (hovered + 1 - (n - 1) / 2) * step; // where the card just over it sits
      x = next + 12 + (x - next) * 0.75;
    } else if (hovered !== null) {
      x -= 2;
    }
    return {
      "--anwyn-hh-x": `${x}em`,
      "--anwyn-hh-y": `${y}em`,
      "--anwyn-hh-rot": `${rot}deg`,
      "--anwyn-hh-s": s,
      "--anwyn-hh-deck": `${u * 2.5}deg`,
      zIndex: i,
      transitionDelay: settled ? "0ms" : `${i * 90}ms`,
      // While it's held up its slot is hidden at once (not faded) and moves without easing,
      // so the flying card is the only one and its landing spot is exact.
      ...(held?.index === i && { visibility: "hidden" as const, transitionDuration: "0s" }),
    } as CSSProperties;
  };

  return (
    // A card stays hovered until another is, or the pointer leaves the hand, so crossing the
    // small gap between two cards doesn't make the hand close and open again.
    <div
      {...rest}
      ref={mergedRef}
      role="group"
      aria-label={label}
      className={cx("anwyn-hh", dealt && "anwyn-hh-dealt", className)}
      style={style}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        setHovered(null);
      }}
    >
      {cards.map((card, i) => (
        <div
          key={isValidElement(card) && card.key !== null ? card.key : i}
          className="anwyn-hh-slot"
          style={fan(i)}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          onPointerEnter={() => setHovered(i)}
          onClick={(e) => setHeld({ index: i, from: e.currentTarget })}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            setHeld({ index: i, from: e.currentTarget });
          }}
        >
          {card}
        </div>
      ))}
      {held && (
        <Held
          card={cards[held.index]}
          label={nameOf(held.index)}
          hint={hint}
          hand={handRef}
          from={held.from}
          onLeave={makeRoom}
          onClose={landed}
        />
      )}
    </div>
  );
}
