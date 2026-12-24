// When it waits, plays and has arrived.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { useReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { play } from "./engine";
import type { HeadlineBy, HeadlineEffect } from "./types";

export type Phase = "waiting" | "playing" | "arrived";

export interface HeadlineState {
  by: HeadlineBy;
  effect: HeadlineEffect;
  delay: number;
  stagger: number;
  when: "view" | "mount";
  replay: boolean;
  /** The words, to notice a change of them. */
  text: string;
  onArrive?: () => void;
}

/** Calls `onDue` once the top of `el` is at 85% of the window, or the page can't be scrolled far enough for that. */
function whenDue(el: Element, onDue: () => void): () => void {
  let atEnd = (): void => {};
  const stopLine = observeInView(
    el,
    (inView) => {
      if (inView) onDue();
    },
    { rootMargin: "0px 0px -15% 0px" },
  );
  const check = (): void => {
    const page = document.documentElement;
    if (window.scrollY + window.innerHeight >= page.scrollHeight - 2) onDue();
  };
  const stopSeen = observeInView(el, (inView) => {
    atEnd();
    if (!inView) return;
    window.addEventListener("scroll", check, { passive: true });
    atEnd = () => window.removeEventListener("scroll", check);
    check();
  });
  return () => {
    stopLine();
    stopSeen();
    atEnd();
  };
}

export function useHeadline(
  root: RefObject<HTMLElement | null>,
  { by, effect, delay, stagger, when, replay, text, onArrive }: HeadlineState,
): { phase: Phase; live: boolean } {
  const still = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("waiting");
  const [live, setLive] = useState(false);
  const arrive = useLatest(onArrive);
  const told = useRef(false);
  const playing = useRef(text);
  const latest = useLatest(text);

  const tell = useCallback(() => {
    if (told.current) return;
    told.current = true;
    arrive.current?.();
  }, [arrive]);

  // If the script came so late that the stylesheet's safety has already shown the words, they stay.
  useIsoLayoutEffect(() => {
    const el = root.current;
    const style = el && getComputedStyle(el);
    if (style?.animationName === "anwyn-headline-show" && style.opacity === "1") {
      setPhase("arrived");
      tell();
    }
    setLive(true);
  }, [root, tell]);

  // The server can't know about reduced motion, so this is only true in the browser.
  useEffect(() => {
    if (still) tell();
  }, [still, tell]);

  useEffect(() => {
    const el = root.current;
    if (!el || still || phase !== "waiting") return;
    let over = false;
    let stop = (): void => {};
    const start = (): void => {
      stop();
      void document.fonts.ready.then(() => {
        if (!over) setPhase("playing");
      });
    };
    if (when === "mount") start();
    else stop = whenDue(el, start);
    return () => {
      over = true;
      stop();
    };
  }, [root, still, phase, when]);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || still || phase !== "playing") return;
    playing.current = latest.current;
    const stop = play(el, {
      by,
      effect,
      delay,
      stagger,
      onDone: () => {
        setPhase("arrived");
        arrive.current?.();
      },
    });
    return stop;
    // New words are dealt with below: they don't start it over.
  }, [root, still, phase, by, effect, delay, stagger, arrive, latest]);

  // New words halfway through are simply there: it arrives once.
  useIsoLayoutEffect(() => {
    if (phase === "playing" && playing.current !== text) setPhase("arrived");
  }, [phase, text]);

  useEffect(() => {
    const el = root.current;
    if (!el || still || !replay || when !== "view" || phase !== "arrived") return;
    return observeInView(el, (inView) => {
      if (!inView && el.getBoundingClientRect().top >= window.innerHeight) setPhase("waiting");
    });
  }, [root, still, replay, when, phase]);

  return { phase: still ? "arrived" : phase, live };
}
