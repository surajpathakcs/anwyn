"use client";

import { useEffect, useRef } from "react";
import { dress } from "./brand-page";

/** The page's own history, in browsers that have it. */
type Moves = Window & { navigation?: EventTarget };

export const bringIntoView = (box: Element): void =>
  box.scrollIntoView({
    block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });

interface LiveProps {
  src: string;
  title: string;
  /** Told where the visitor has gone in it. */
  onPath?: (path: string) => void;
  className?: string;
}

/** One of our own pages, running inside this one, in the colours that were chosen here. */
export function Live({ src, title, onPath, className = "" }: LiveProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const told = useRef(onPath);
  useEffect(() => {
    told.current = onPath;
  });

  useEffect(() => {
    const inside = frame.current;
    if (!inside) return;
    let moves: EventTarget | undefined;
    const tell = () => told.current?.(inside.contentWindow?.location.pathname ?? "");
    // Its emails come in at the top, which may be under our header. Whoever uses it gets to see all of it.
    const show = () => bringIntoView(inside);
    const ready = () => {
      inside.contentWindow?.addEventListener("click", show);
      dress(inside);
      moves = (inside.contentWindow as Moves | null)?.navigation;
      moves?.addEventListener("currententrychange", tell);
    };
    inside.addEventListener("load", ready);
    // It may have loaded before this ran.
    if (inside.contentDocument?.readyState === "complete" && inside.contentWindow?.location.href !== "about:blank")
      ready();
    return () => {
      inside.removeEventListener("load", ready);
      moves?.removeEventListener("currententrychange", tell);
    };
  }, []);

  // It doesn't scroll by itself, so the wheel always moves this page.
  return (
    <iframe
      ref={frame}
      src={src}
      title={title}
      data-brand=""
      scrolling="no"
      className={`block h-[min(46rem,calc(100svh-6.5rem))] min-h-[34rem] w-full scroll-mt-18 scroll-mb-4 bg-background ${className}`}
    />
  );
}
