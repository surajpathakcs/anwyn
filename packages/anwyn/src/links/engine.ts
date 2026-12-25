// Watches where the nodes are and draws the links between them, in the same frame as they move.
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { ports, sidesOf, type Box } from "./geometry";
import { createStrand, type Strand } from "./strand";
import type { LinksShape, NodeLink } from "./types";

export interface Parts {
  root: HTMLElement;
  /** A `<g>` for each link, under the nodes. */
  lines: SVGSVGElement;
  /** The same, over them. */
  knots: SVGSVGElement;
  /** An element for each link, empty if it has no label. */
  tags: HTMLElement;
}
export interface Engine {
  set(links: readonly (NodeLink & { key: string })[], shape: LinksShape): void;
  /** Something may have moved. */
  look(): void;
  dispose(): void;
}

/** Frames to go on looking after the last thing moved. */
const PATIENCE = 12;

export function runLinks(parts: Parts, nodes: ReadonlyMap<string, HTMLElement>, calm: boolean): Engine {
  const { root, lines, knots, tags } = parts;
  const strands = new Map<string, Strand>();
  let order: { key: string; strand: Strand }[] = [];
  let shape: LinksShape = "thread";
  let seen = false;
  let boxes = new Map<string, Box>();
  let quiet = 0;
  let watched: ReadonlySet<Element> = new Set();

  /** True if a node isn't where it was. */
  const measure = (): boolean => {
    const from = lines.getBoundingClientRect();
    // In something that is scaled, a pixel isn't one.
    const scale = from.width / (root.clientWidth || 1) || 1;
    const next = new Map<string, Box>();
    let moved = nodes.size !== boxes.size;
    for (const [id, el] of nodes) {
      const { left, top, width, height } = el.getBoundingClientRect();
      const [x, y, w, h] = [left - from.left, top - from.top, width, height].map((n) => n / scale);
      const box = { x, y, w, h };
      const was = boxes.get(id);
      moved ||=
        !was ||
        Math.abs(was.x - box.x) + Math.abs(was.y - box.y) + Math.abs(was.w - box.w) + Math.abs(was.h - box.h) > 0.05;
      next.set(id, box);
    }
    if (moved) {
      boxes = next;
      const now = new Set<Element>(nodes.values());
      for (const el of watched) if (!now.has(el)) sizes.unobserve(el);
      for (const el of now) if (!watched.has(el)) sizes.observe(el);
      watched = now;
    }
    return moved;
  };

  const hold = (): void => {
    /** The ends at each side of each node, and what they go to. */
    const sides = new Map<string, { box: Box; way: readonly [number, number]; toward: number[] }>();
    const held = order.flatMap(({ strand }) => {
      const a = boxes.get(strand.link.from);
      const b = boxes.get(strand.link.to);
      // Not in the page, or not shown.
      if (!a || !b || !a.w || !b.w) return [];
      const ways = sidesOf(a, b, strand.way);
      strand.way = ways[0];
      const at = [
        { id: strand.link.from, box: a, other: b },
        { id: strand.link.to, box: b, other: a },
      ].map(({ id, box, other }, end) => {
        const way = ways[end];
        const key = `${id} ${way.join()}`;
        const side = sides.get(key) ?? { box, way, toward: [] };
        sides.set(key, side);
        side.toward.push(way[0] ? other.y + other.h / 2 : other.x + other.w / 2);
        return { key, place: side.toward.length - 1 };
      });
      return [{ strand, a, b, at }];
    });
    const spots = new Map([...sides].map(([key, { box, way, toward }]) => [key, ports(box, way, toward)]));
    const spot = ({ key, place }: { key: string; place: number }): readonly [number, number] =>
      spots.get(key)?.[place] ?? [0, 0];
    for (const { strand, a, b, at } of held) strand.hold(a, b, [spot(at[0]), spot(at[1])]);
  };

  const draw = (): void => {
    order.forEach(({ strand }, i) => {
      const { from, to } = strand.link;
      const drawn = boxes.get(from)?.w && boxes.get(to)?.w ? strand.draw(shape) : null;
      const paths = (lines.children[i] as SVGGElement | undefined)?.children;
      const knot = knots.children[i] as SVGGElement | undefined;
      const tag = tags.children[i] as HTMLElement | undefined;
      if (!paths || !knot || !tag) return;
      const [far, near, head] = drawn?.drops ?? ["", "", ""];
      const all = [drawn?.line ?? "", drawn?.line ?? "", drawn?.line ?? "", far, near, head, head];
      all.forEach((d, n) => paths[n].setAttribute("d", d));
      const tied = drawn?.knots.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h.01`).join("") ?? "";
      for (const path of knot.children) path.setAttribute("d", tied);
      if (drawn) {
        const [x, y] = drawn.middle;
        tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      }
      tag.toggleAttribute("data-anwyn-shown", drawn !== null && drawn.grown > 0.6);
    });
  };

  const loop = createLoop({
    target: root,
    step: (dt) => {
      const moved = measure();
      if (moved) hold();
      let moves = false;
      for (const { strand } of order) if (strand.step(dt, calm)) moves = true;
      draw();
      quiet = moved || moves ? 0 : quiet + 1;
      return quiet < PATIENCE;
    },
  });
  const wake = (): void => {
    quiet = 0;
    loop.wake();
  };
  /** At once: whoever moved something did so in this frame, and it isn't on the screen yet. */
  const look = (): void => {
    if (measure()) {
      hold();
      if (calm) for (const { strand } of order) strand.step(0, true);
      draw();
    }
    wake();
  };

  const sizes = new ResizeObserver(look);
  sizes.observe(root);
  // Anything written to the page in here may move a node: a class, a style, an element more or less.
  const written = new MutationObserver((records) => {
    // What is drawn here is written too.
    if (records.some(({ target }) => !tags.contains(target))) look();
  });
  written.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["style", "class", "hidden", "open"],
  });
  const listens = ["transitionrun", "transitionstart", "animationstart", "load", "toggle"] as const;
  for (const type of listens) root.addEventListener(type, wake, true);
  document.addEventListener("scroll", look, { capture: true, passive: true });

  // A pointer that brushes past a thread sets it swinging.
  let last: { x: number; y: number; at: number } | null = null;
  const brush = (event: PointerEvent): void => {
    if (calm || shape === "step" || event.pointerType !== "mouse") return;
    const from = lines.getBoundingClientRect();
    const scale = from.width / (root.clientWidth || 1) || 1;
    const now = { x: (event.clientX - from.left) / scale, y: (event.clientY - from.top) / scale, at: event.timeStamp };
    const took = last ? now.at - last.at : 0;
    if (last && took > 0 && took < 100) {
      const limit = (v: number): number => Math.max(-160, Math.min(160, v));
      const vx = limit(((now.x - last.x) / took) * 140);
      const vy = limit(((now.y - last.y) / took) * 140);
      for (const { strand } of order) if (strand.brush(now.x, now.y, vx, vy)) wake();
    }
    last = now;
  };
  root.addEventListener("pointermove", brush, { passive: true });

  const start = (): void => {
    order.forEach(({ strand }, i) => strand.grow(calm, i * 0.11));
    wake();
  };
  const unsee = observeInView(
    root,
    (inView) => {
      if (!inView || seen) return;
      seen = true;
      start();
    },
    { rootMargin: "-12% 0px" },
  );

  return {
    set(links, next) {
      shape = next;
      const keep = new Set(links.map(({ key }) => key));
      for (const key of strands.keys()) if (!keep.has(key)) strands.delete(key);
      order = links.map((link) => {
        const strand = strands.get(link.key) ?? createStrand(link, [1, 0]);
        strand.link = link;
        strands.set(link.key, strand);
        return { key: link.key, strand };
      });
      measure();
      hold();
      if (seen) start();
      draw();
      wake();
    },
    look,
    dispose() {
      loop.dispose();
      sizes.disconnect();
      written.disconnect();
      unsee();
      for (const type of listens) root.removeEventListener(type, wake, true);
      document.removeEventListener("scroll", look, { capture: true });
      root.removeEventListener("pointermove", brush);
    },
  };
}
