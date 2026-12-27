"use client";

import { Component, startTransition, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import type { Slug } from "@/content/pieces";
import { demos, widths } from "./demos";
import { oneByOne } from "./one-by-one";

/** Drawn smaller than SMALLEST to be seen whole, a demo is drawn at READABLE instead and runs out of its card. */
const SMALLEST = 0.42;
const READABLE = 0.58;

/** Pieces that need a page's width to be themselves. They keep it, and run out past the card's side. */
const wide: ReadonlySet<Slug> = new Set(["sidebar"]);

/** If a demo can't be had, its picture stays. */
class Safe extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The piece itself, working, scaled to fit its card. `children` is its picture, seen until it's ready and again once
 * the card is far away, so only the few demos around you are running.
 */
export function LivePiece({ slug, children }: { slug: Slug; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const stand = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const Demo = demos[slug];

  useEffect(() => {
    const element = card.current;
    if (!element) return;
    let callOff = () => {};
    const watch = new IntersectionObserver(
      ([entry]) => {
        const holds = element.contains(document.activeElement);
        if (!entry.isIntersecting && holds) return; // never take away what someone is using
        callOff();
        if (entry.isIntersecting) {
          callOff = oneByOne(() => startTransition(() => setNear(true)));
        } else {
          setNear(false);
          setReady(false);
        }
      },
      { rootMargin: "60% 0px" },
    );
    watch.observe(element);
    return () => {
      callOff();
      watch.disconnect();
    };
  }, []);

  useEffect(() => {
    const box = card.current;
    const demo = stand.current;
    if (!near || !box || !demo) return;
    const fit = () => {
      if (!demo.childElementCount || demo.offsetHeight < 8) return;
      const room = box.clientWidth < 420 ? 20 : 36;
      if (wide.has(slug)) {
        demo.style.width = `${widths[slug]}px`;
        demo.style.scale = String(Math.max(READABLE, box.clientHeight / demo.offsetHeight));
        box.toggleAttribute("data-wide", true);
        setReady(true);
        return;
      }
      const width = Math.min(widths[slug] ?? 560, window.innerWidth < 640 ? 440 : Infinity);
      demo.style.width = `${width}px`;
      const across = Math.min((box.clientWidth - room * 2) / width, 1);
      const whole = Math.min(across, (box.clientHeight - room * 2) / demo.offsetHeight);
      // Too tall to be read whole: it keeps its size, starts at the top, and fades out where the card ends.
      const tall = whole < Math.min(across, SMALLEST);
      demo.style.scale = String(tall ? Math.min(across, READABLE) : whole);
      box.toggleAttribute("data-tall", tall);
      setReady(true);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    watch.observe(demo);
    return () => watch.disconnect();
  }, [near, slug]);

  return (
    <div ref={card} className="live-card" data-ready={ready || undefined}>
      <div aria-hidden="true" className="live-picture">
        {children}
      </div>
      {near && Demo ? (
        <div ref={stand} className="live-stand">
          <Safe onFail={() => setReady(false)}>
            <Suspense fallback={null}>
              <Demo />
            </Suspense>
          </Safe>
        </div>
      ) : null}
    </div>
  );
}
