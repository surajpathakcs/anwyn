"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "../internal/cx";

// Must match the stylesheet: at this width and up the hand is fanned, below it it's a row.
const FANNED = "(min-width: 1024px)";

// Variables the overlay copies from the hand, because it is drawn outside it.
const CARRIED = ["--anwyn-hh-backdrop", "--anwyn-hh-z", "--anwyn-hh-hint"];
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A card held up to look at. It flies out of the hand to the middle, turning over once, and
 * floats there; when let go it turns back over and lands in its place, all in one movement.
 * Only the backdrop fades; the card never does, and its place in the hand reappears under it.
 */
export function Held({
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
      // Let go on its way up, it turns round from where it is; its own place is measured with it out of the air.
      const air = back && flying.current?.playState === "running" ? getComputedStyle(el).transform : null;
      flying.current?.cancel();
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
      return el.animate(
        back ? [{ transform: air ?? middle }, { transform: inHand }] : [{ transform: inHand }, { transform: middle }],
        {
          duration: still ? 0 : air ? 700 : back ? 900 : 950,
          easing: back && !air ? "cubic-bezier(0.65, 0, 0.35, 1)" : "cubic-bezier(0.2, 0.8, 0.2, 1)",
          fill: "forwards",
        },
      );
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
      {hint !== false && hint !== null && <p className={cx("anwyn-hh-hint", leaving && "anwyn-hh-closing")}>{hint}</p>}
    </div>,
    document.body,
  );
}
