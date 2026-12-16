"use client";

import { type CSSProperties, type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";

/**
 * Where you are in a long read. On wide screens, a line down the left with the article's sections
 * beside it: a glowing pixel rides the line as you read, each section's mark lights up as it
 * passes, and the section you're in opens to show its subsections. Below the list, a meter and the
 * minutes left. On narrow screens, and for articles without headings, a slim bar across the top.
 *
 * Reads the h2s (sections) and h3s (subsections) of the article. Import its styles once:
 * `import "seren/reading-line.css"`.
 */
export interface ReadingLineProps {
  /** The article to follow: a CSS selector or a ref. Defaults to the page's first `article`. */
  target?: string | RefObject<HTMLElement | null>;
  /** Where the reading line sits, in px from the top of the window. A section counts as being read once its heading is above it. Default 100. */
  offset?: number;
  /** Reading speed, for the minutes left. Default 238. */
  wordsPerMinute?: number;
  /** The colours of the pixel, the trail and the meter, from shadow to highlight. Defaults to the rose's: indigo to orange. */
  palette?: readonly string[];
  /** The accessible name of the contents list. Default "Contents". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

type Heading = { at: number; id: string; text: string };
type Section = Heading & { subs: Heading[] };

/** The rose's colours, from shadow to highlight. */
export const ROSE = [
  "#3B32E8",
  "#5A34EC",
  "#7B3BF2",
  "#A03CD6",
  "#C63FC8",
  "#E03FA8",
  "#F43F8E",
  "#FF4D5E",
  "#FF6A3A",
  "#FF7A3D",
  "#FF9548",
  "#FFAE5C",
] as const;

/** A heading's id from its text, as most Markdown renderers make them. */
function slug(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-");
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

function find(target: ReadingLineProps["target"]): HTMLElement | null {
  if (!target) return document.querySelector("article");
  if (typeof target === "string") return document.querySelector<HTMLElement>(target);
  return target.current;
}

export function ReadingLine({
  target,
  offset = 100,
  wordsPerMinute = 238,
  palette = ROSE,
  label = "Contents",
  className,
  style,
}: ReadingLineProps) {
  const [sections, setSections] = useState<Section[]>([]);
  // The heading being read, as an index into all headings in order; -1 before the first.
  const [at, setAt] = useState(-1);
  const [article, setArticle] = useState<HTMLElement | null>(null);

  const rail = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLSpanElement | null)[]>([]);

  // Find the article and read its sections, giving any heading without an id one.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const el = find(target);
      setArticle(el);
      if (!el) return;
      const taken = new Set<string>();
      const found: Section[] = [];
      el.querySelectorAll("h2, h3").forEach((h, at) => {
        const text = h.textContent?.trim() ?? "";
        if (!h.id) {
          const base = slug(text) || "section";
          let id = base;
          for (let n = 2; taken.has(id) || document.getElementById(id); n++) id = `${base}-${n}`;
          h.id = id;
        }
        taken.add(h.id);
        const heading = { at, id: h.id, text };
        // A subsection before any section is shown as a section.
        if (h.tagName === "H3" && found.length) found[found.length - 1].subs.push(heading);
        else found.push({ ...heading, subs: [] });
      });
      setSections(found);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // Follow the scroll.
  useEffect(() => {
    if (!article) return;
    const headings = sections.flatMap((sec) => [sec, ...sec.subs]).map((h) => document.getElementById(h.id));
    if (headings.some((h) => !h)) return;
    const words = article.innerText.split(/\s+/).length;

    let tops: number[] = [];
    let end = 0;
    const measure = () => {
      const y = window.scrollY;
      tops = headings.map((h) => h!.getBoundingClientRect().top + y);
      end = article.getBoundingClientRect().bottom + y;
    };

    let current = -1;
    let shown = "";
    let raf = 0;
    let until = 0;

    const frame = () => {
      raf = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      const line = y + offset;
      const n = tops.length;

      let k = -1;
      while (k + 1 < n && tops[k + 1] <= line + 1) k++;
      if (n && y >= max - 2) k = n - 1;
      if (k !== current) {
        current = k;
        setAt(k);
      }

      // How much of the article has gone by: all of it once its end is in view.
      const span = Math.min(end - vh, max);
      const p = span > 0 ? clamp(y / span) : 1;
      bar.current?.style.setProperty("--p", p.toFixed(4));
      meter.current?.style.setProperty("--n", String(Math.round(p * palette.length)));
      const text = `${Math.round(p * 100)}%|${p > 0.995 ? "done" : `${Math.max(1, Math.ceil(((1 - p) * words) / wordsPerMinute))} min left`}`;
      if (text !== shown && pct.current && left.current) {
        shown = text;
        [pct.current.textContent, left.current.textContent] = text.split("|");
      }

      // The pixel on the line: between the marks of the heading being read and the next one, as far
      // along as the reading line is between those two headings in the article.
      const m = map.current;
      if (m && m.offsetParent && n) {
        const box = m.getBoundingClientRect();
        const mark = (i: number) => {
          const r = marks.current[i]?.getBoundingClientRect();
          return r ? r.top + r.height / 2 - box.top : 0;
        };
        const [a, b, from, to] =
          k < 0
            ? [offset, tops[0], 0, mark(0)]
            : k < n - 1
              ? [tops[k], tops[k + 1], mark(k), mark(k + 1)]
              : [tops[k], Math.min(end, max + offset), mark(k), box.height];
        const t = b > a ? clamp((line - a) / (b - a)) : 1;
        const hy = from + (to - from) * t;
        if (head.current) head.current.style.transform = `translate3d(0, ${hy.toFixed(2)}px, 0)`;
        if (fill.current) fill.current.style.transform = `scaleY(${box.height ? (hy / box.height).toFixed(4) : 0})`;

        // If the list is taller than the rail, keep the pixel in view.
        const sc = scroller.current;
        if (sc && sc.scrollHeight > sc.clientHeight + 1) {
          const goal = Math.min(sc.scrollHeight - sc.clientHeight, Math.max(0, hy - sc.clientHeight * 0.4));
          sc.scrollTop += (goal - sc.scrollTop) * 0.2;
          if (Math.abs(goal - sc.scrollTop) > 0.5) until = Math.max(until, performance.now() + 100);
        }

        // Step aside once the article has gone by.
        rail.current?.classList.toggle("seren-rl-away", end - y < vh * 0.55);
      }

      if (performance.now() < until) raf = requestAnimationFrame(frame);
    };

    // Run for a moment after anything moves, long enough for a section to finish opening.
    const kick = () => {
      until = performance.now() + 900;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const resized = new ResizeObserver(() => {
      measure();
      kick();
    });
    resized.observe(article);
    measure();
    kick();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      resized.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, [article, sections, offset, wordsPerMinute, palette.length]);

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Just past the reading line, so the section is the one being read when it lands.
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset + 4, behavior: still ? "auto" : "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  const open = sections.findIndex((sec, i) => at >= sec.at && (i === sections.length - 1 || at < sections[i + 1].at));

  // Four colours picked along the palette: the trail and the bar run c1 → c2 → c3, and the pixel
  // glows c3 with a hi rim. With the rose, that's indigo, violet, orange and peach.
  const pick = (f: number) => palette[Math.round((palette.length - 1) * f)];
  const colours = {
    "--seren-rl-c1": pick(0),
    "--seren-rl-c2": pick(0.36),
    "--seren-rl-c3": pick(0.82),
    "--seren-rl-hi": pick(1),
    ...style,
  } as CSSProperties;

  const link = (h: Heading, sub: boolean) => (
    <a
      href={`#${h.id}`}
      onClick={(e) => go(e, h.id)}
      className={cx("seren-rl-link", sub && "seren-rl-sub", h.at <= at && "seren-rl-lit", h.at === at && "seren-rl-active")}
      aria-current={h.at === at ? "location" : undefined}
      title={h.text}
    >
      <span
        ref={(el) => {
          marks.current[h.at] = el;
        }}
        className="seren-rl-mark"
      />
      <span className="seren-rl-label">{h.text}</span>
    </a>
  );

  return (
    <>
      {sections.length > 0 && (
        <nav ref={rail} className={cx("seren-rl", className)} style={colours} aria-label={label}>
          <div ref={scroller} className="seren-rl-scroller" data-lenis-prevent>
            <div ref={map} className="seren-rl-map">
              <div className="seren-rl-track" aria-hidden>
                <div ref={fill} className="seren-rl-fill" />
              </div>
              <div ref={head} className="seren-rl-head" aria-hidden />
              <ol className="seren-rl-list">
                {sections.map((sec, i) => (
                  <li key={sec.id} className={i === open ? "seren-rl-open" : undefined} style={{ "--i": i } as CSSProperties}>
                    {link(sec, false)}
                    {sec.subs.length > 0 && (
                      <div className="seren-rl-subs" inert={i !== open}>
                        <ol>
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
          <div className="seren-rl-readout">
            <div ref={meter} className="seren-rl-meter" aria-hidden>
              {palette.map((colour, i) => (
                <span key={i} style={{ "--i": i, background: colour } as CSSProperties} />
              ))}
            </div>
            <span ref={pct}>0%</span> · <span ref={left} />
          </div>
        </nav>
      )}
      {article && (
        <div ref={bar} className={cx("seren-rl-bar", sections.length > 0 && "seren-rl-narrow")} style={colours} aria-hidden>
          <div className="seren-rl-bar-fill" />
          <div className="seren-rl-bar-bead" />
        </div>
      )}
    </>
  );
}

export default ReadingLine;
