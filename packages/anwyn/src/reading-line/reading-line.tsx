"use client";

import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { ROSE } from "./colours";
import { createFollower } from "./engine";
import { watchHeadings } from "./headings";
import { flatten, openSection, type Heading, type Section } from "./outline";
import type { ReadingLineProps } from "./types";

/** Where you are in a long read: a glowing pixel rides a line down the article's sections. A slim bar on narrow screens. */
export function ReadingLine({
  target,
  offset = 100,
  wordsPerMinute = 238,
  palette = ROSE,
  label = "Contents",
  className,
  style,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: ReadingLineProps) {
  const [sections, setSections] = useState<Section[]>([]);
  // The heading being read, as an index into all headings in order; -1 before the first.
  const [at, setAt] = useState(-1);
  const [article, setArticle] = useState<HTMLElement | null>(null);

  const rail = useRef<HTMLElement>(null);
  const railRef = useMergedRefs(rail, ref);
  const scroller = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => watchHeadings(target, setArticle, setSections), [target]);

  // Follow the scroll.
  useEffect(() => {
    if (!article) return;
    const headings = flatten(sections).map((h) => document.getElementById(h.id));
    const found: HTMLElement[] = [];
    for (const h of headings) {
      if (!h) return;
      found.push(h);
    }
    return createFollower({
      article,
      headings: found,
      offset,
      wordsPerMinute,
      steps: palette.length,
      parts: { rail, scroller, map, fill, head, meter, pct, left, bar, marks },
      onHeading: setAt,
    });
  }, [article, sections, offset, wordsPerMinute, palette.length]);

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Just past the reading line, so the section is the one being read when it lands.
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - offset + 4,
      behavior: still ? "auto" : "smooth",
    });
    history.replaceState(null, "", `#${id}`);
  };

  const open = openSection(sections, at);

  // Four colours picked along the palette: the trail and the bar run c1 → c2 → c3, and the pixel
  // glows c3 with a hi rim. With the rose, that's indigo, violet, orange and peach.
  const pick = (f: number) => palette[Math.round((palette.length - 1) * f)];
  const colours = {
    "--anwyn-rl-c1": pick(0),
    "--anwyn-rl-c2": pick(0.36),
    "--anwyn-rl-c3": pick(0.82),
    "--anwyn-rl-hi": pick(1),
    ...style,
  } as CSSProperties;

  const link = (h: Heading, sub: boolean) => (
    <a
      href={`#${h.id}`}
      onClick={(e) => go(e, h.id)}
      className={cx(
        "anwyn-rl-link",
        sub && "anwyn-rl-sub",
        h.at <= at && "anwyn-rl-lit",
        h.at === at && "anwyn-rl-active",
      )}
      aria-current={h.at === at ? "location" : undefined}
      title={h.text}
    >
      <span
        ref={(el) => {
          marks.current[h.at] = el;
        }}
        className="anwyn-rl-mark"
      />
      <span className="anwyn-rl-label">{h.text}</span>
    </a>
  );

  return (
    <>
      {sections.length > 0 && (
        <nav
          {...rest}
          ref={railRef}
          className={cx("anwyn-rl", className)}
          style={colours}
          aria-label={ariaLabel ?? label}
        >
          <div ref={scroller} className="anwyn-rl-scroller" data-lenis-prevent>
            <div ref={map} className="anwyn-rl-map">
              <div className="anwyn-rl-track" aria-hidden>
                <div ref={fill} className="anwyn-rl-fill" />
              </div>
              <div ref={head} className="anwyn-rl-head" aria-hidden />
              <ol role="list" className="anwyn-rl-list">
                {sections.map((sec, i) => (
                  <li
                    key={sec.id}
                    className={i === open ? "anwyn-rl-open" : undefined}
                    style={{ "--i": i } as CSSProperties}
                  >
                    {link(sec, false)}
                    {sec.subs.length > 0 && (
                      <div className="anwyn-rl-subs" inert={i !== open}>
                        <ol role="list">
                          {sec.subs.map((sub) => (
                            <li key={sub.id}>{link(sub, true)}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="anwyn-rl-readout">
            <div ref={meter} className="anwyn-rl-meter" aria-hidden>
              {palette.map((colour, i) => (
                <span key={i} style={{ "--i": i, background: colour } as CSSProperties} />
              ))}
            </div>
            <span ref={pct}>0%</span> · <span ref={left} />
          </div>
        </nav>
      )}
      {article && (
        <div
          ref={bar}
          className={cx("anwyn-rl-bar", sections.length > 0 && "anwyn-rl-narrow")}
          style={colours}
          aria-hidden
        >
          <div className="anwyn-rl-bar-fill" />
          <div className="anwyn-rl-bar-bead" />
        </div>
      )}
    </>
  );
}
