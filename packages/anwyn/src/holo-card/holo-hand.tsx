"use client";

import { Children, isValidElement, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { fanPlace, fanStep } from "./fan";
import { Held } from "./held-card";
import type { HoloHandProps } from "./types";

interface HeldCard {
  index: number;
  from: HTMLElement;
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
    const named =
      isValidElement<{ label?: unknown }>(card) && typeof card.props.label === "string" ? card.props.label : "";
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

  const step = fanStep(n);

  /** Card i's place as the variables the stylesheet reads. */
  const fan = (i: number): CSSProperties => {
    const { x, y, rot, s, u } = fanPlace(i, n, step, hovered, parting);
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
