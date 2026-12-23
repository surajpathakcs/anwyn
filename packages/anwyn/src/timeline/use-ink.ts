// Follows the scroll: the share of ink goes straight to the line, the reached entry and year to React.
import { useEffect, useState, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { subscribeScrollFrame } from "../internal/scroll";
import { groupAt, ink, readingPoint } from "./ink";

export interface Reached {
  entry: number;
  group: number;
}

/** `shape` changes whenever the entries or their groups do. */
export function useInk(root: RefObject<HTMLDivElement | null>, shape: string): Reached {
  const [reached, setReached] = useState<Reached>({ entry: -1, group: 0 });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const all = (name: string): HTMLElement[] => [...el.querySelectorAll<HTMLElement>(`.anwyn-timeline-${name}`)];
    const entries = all("entry");
    const groups = all("group");
    const marks = all("mark");
    const line = el.querySelector<HTMLElement>(".anwyn-timeline-line");
    const wheel = el.querySelector<HTMLElement>(".anwyn-timeline-wheel");
    // Which group each entry is in.
    const home = entries.map((entry) => groups.findIndex((group) => group.contains(entry)));

    let tops: number[] = [];
    let heights: number[] = [];
    let groupTops: number[] = [];
    let mark = 0;
    let hand = 0;
    const measure = (): void => {
      const from = el.getBoundingClientRect().top;
      const boxes = entries.map((entry) => entry.getBoundingClientRect());
      tops = boxes.map((box) => box.top - from);
      heights = boxes.map((box) => box.height);
      groupTops = groups.map((group) => group.getBoundingClientRect().top - from);
      const first = marks.at(0)?.getBoundingClientRect();
      mark = first ? first.top + first.height / 2 - boxes[0].top : 0;
      // Half way down the year, where it sticks.
      hand = wheel ? (parseFloat(getComputedStyle(wheel).top) || 0) + wheel.offsetHeight / 2 : 0;
    };

    let next = { share: 0, entry: -1, group: 0 };
    const read = (): void => {
      const top = el.getBoundingClientRect().top;
      const height = window.innerHeight;
      const left = Math.max(0, document.documentElement.scrollHeight - window.scrollY - height);
      const { share, index } = ink(tops, heights, mark, readingPoint(height, left) - top);
      let group = groupAt(groupTops, hand - top);
      // At the end of the page the last years can't come up to their place.
      if (left < 1 && index >= 0) group = Math.max(group, home[index]);
      next = { share, entry: index, group };
    };
    const write = (): void => {
      line?.style.setProperty("--anwyn-timeline-ink", next.share.toFixed(4));
      const { entry, group } = next;
      setReached((was) => (was.entry === entry && was.group === group ? was : { entry, group }));
    };
    const now = (): void => {
      read();
      write();
    };

    let stop: (() => void) | null = null;
    const resized = new ResizeObserver(() => {
      measure();
      now();
    });
    for (const one of [el, ...entries]) resized.observe(one);
    measure();
    const unwatch = observeInView(el, (inView) => {
      stop?.();
      stop = inView ? subscribeScrollFrame(read, write) : null;
      // One last look, so a jump past it doesn't leave it half inked.
      if (!inView) now();
    });
    return () => {
      stop?.();
      unwatch();
      resized.disconnect();
    };
  }, [root, shape]);

  return reached;
}
