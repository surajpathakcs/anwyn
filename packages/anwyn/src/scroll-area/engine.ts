// Watches a native scroller: sizes its bars, says where there is more, and keeps to the end. No React.
import { holdBar } from "./hold";
import { makeWay } from "./inner";
import { barOn, isAtEnd, roomIn, scrolls, staysAtEnd } from "./measure";
import { goTo, reachOf, type Way } from "./reach";

/** How long the bar stays once the scrolling is over (ms). */
const LINGER = 900;

interface Parts {
  root: HTMLElement;
  viewport: HTMLElement;
  content: HTMLElement;
}

interface Options extends Parts {
  axis: Way | "both";
  stick: () => boolean;
  /** Told whenever there starts or stops being something to scroll. */
  onScrolls: (yes: boolean) => void;
}

/** Where the bar can't follow the scroller by itself, it's told on every scroll. */
const follows = (): boolean => typeof CSS !== "undefined" && CSS.supports("timeline-scope: --a");

export function createScroll({ root, viewport, content, axis, stick, onScrolls }: Options): () => void {
  const ways: Way[] = axis === "both" ? ["y", "x"] : [axis];
  const end = ways[0];
  const bars = ways.flatMap((way) => {
    const rail = root.querySelector<HTMLElement>(`:scope > [data-anwyn-rail="${way}"]`);
    return rail ? [{ way, rail }] : [];
  });
  const byHand = !follows();
  let stuck = stick();
  let last = 0;
  let timer = 0;
  let did: boolean | null = null;

  /** Cheap enough for every scroll: nothing here asks for a new layout. */
  const look = (): void => {
    const more: string[] = [];
    for (const way of ways) {
      const reach = reachOf(viewport, way);
      if (!scrolls(reach)) continue;
      // Which side the start is on is for the sheet to say: it hears of a new direction, and this doesn't.
      const sides = way === "y" ? ["top", "bottom"] : ["start", "end"];
      if (reach.at > 1) more.push(sides[0]);
      if (!isAtEnd(reach)) more.push(sides[1]);
      if (byHand) root.style.setProperty(`--at-${way}`, String(Math.min(1, reach.at / roomIn(reach))));
    }
    const said = more.join(" ");
    if (viewport.dataset.anwynMore !== said) viewport.dataset.anwynMore = said;
  };

  const measure = (): void => {
    if (stuck && stick()) goTo(viewport, end, roomIn(reachOf(viewport, end)));
    last = reachOf(viewport, end).at;
    const going = ways.filter((way) => scrolls(reachOf(viewport, way)));
    root.dataset.anwynScrolls = going.join(" ");
    for (const { way, rail } of bars) {
      const { length, travel } = barOn(way === "y" ? rail.clientHeight : rail.clientWidth, reachOf(viewport, way));
      rail.style.setProperty("--length", `${length}px`);
      rail.style.setProperty("--travel", `${travel}px`);
      rail.toggleAttribute("data-anwyn-none", !length);
    }
    look();
    if (going.length > 0 !== did) onScrolls((did = going.length > 0));
  };

  const hold = (): void => {
    const on = stuck && stick();
    if (on !== viewport.hasAttribute("data-anwyn-stuck")) viewport.toggleAttribute("data-anwyn-stuck", on);
  };
  const onScroll = (): void => {
    const reach = reachOf(viewport, end);
    const was = stuck;
    stuck = staysAtEnd(was, last, reach);
    last = reach.at;
    hold();
    look();
    // More arrived and we followed: nobody is scrolling.
    if (was && stuck && stick()) return;
    if (!timer) root.setAttribute("data-anwyn-moving", "");
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = 0;
      root.removeAttribute("data-anwyn-moving");
    }, LINGER);
  };

  hold();
  measure();
  viewport.addEventListener("scroll", onScroll, { passive: true });
  const watch = new ResizeObserver(measure);
  watch.observe(viewport);
  watch.observe(content);
  const letGo = bars.map(({ way, rail }) => holdBar({ root, viewport, rail, way }));
  letGo.push(makeWay(root, viewport));

  return () => {
    viewport.removeEventListener("scroll", onScroll);
    watch.disconnect();
    clearTimeout(timer);
    root.removeAttribute("data-anwyn-moving");
    for (const stop of letGo) stop();
  };
}
