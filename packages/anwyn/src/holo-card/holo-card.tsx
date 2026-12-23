"use client";

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { cx } from "../internal/cx";
import { foil } from "./foil";
import type { HoloCardProps } from "./types";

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

/**
 * A holographic card with your content on its face. Size it with `font-size`: everything on it
 * is in em, 25em × 35em. Or set `--anwyn-hc-width`.
 */
export function HoloCard({
  children,
  picture,
  foil: foiled = !picture,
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
        {picture ? <div className="anwyn-hc-picture">{picture}</div> : null}
        {foiled ? <div className="anwyn-hc-sheen" aria-hidden /> : null}
        <div className="anwyn-hc-face">{children}</div>
        {foiled ? <div className="anwyn-hc-holo" aria-hidden /> : null}
        <div className="anwyn-hc-glare" aria-hidden />
      </div>
    </div>
  );
}
