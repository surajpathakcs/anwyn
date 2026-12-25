// One link as it is drawn: its line for this moment, and what runs along it.
import { hash32 } from "../internal/math";
import { looseEnd, lineOf, measure, pathOf, pointAt, sagOf, type Box, type Line, type Way } from "./geometry";
import { createSway, spring, type Spring } from "./sway";
import type { LinksShape, NodeLink } from "./types";

/** Between two drops of light (px), and how fast they run (px a second). */
const APART = 190;
const PACE = 88;
/** Seconds to go from one node to the other for the first time. */
const GROW = 0.95;

export interface Drawn {
  /** The thread, whole or in two. */
  line: string;
  /** The drops of light, from the faintest tail to the bright head. */
  drops: readonly [string, string, string];
  knots: readonly (readonly [number, number])[];
  middle: readonly [number, number];
  /** 0 to 1: how far it has come. */
  grown: number;
}

/** Where on a node an end is held, as shares of its size from its middle. */
type Hold = [number, number];

export interface Strand {
  link: NodeLink;
  way: Way;
  /** Puts its ends where the nodes are now. `at` are the places it should have on them. */
  hold(a: Box, b: Box, ports: readonly [readonly [number, number], readonly [number, number]]): void;
  /** False when there's nothing left to move. */
  step(dt: number, calm: boolean): boolean;
  grow(calm: boolean, wait: number): void;
  brush(x: number, y: number, vx: number, vy: number): boolean;
  draw(shape: LinksShape): Drawn | null;
}

export function createStrand(link: NodeLink, way: Way): Strand {
  const sway = createSway();
  const apart: Spring = { at: link.state === "failed" ? 1 : 0, speed: 0 };
  let ends: [number, number, number, number] | null = null;
  let holds: [Hold, Hold] | null = null;
  let boxes: readonly [Box, Box] | null = null;
  let wanted: readonly [readonly [number, number], readonly [number, number]] = [
    [0, 0],
    [0, 0],
  ];
  let sag = 0;
  /** How far apart they usually are. Brought closer than that, the thread hangs lower. */
  let usual = 0;
  /** Seconds it has been growing. Below 0 it waits, and null is not yet. */
  let since: number | null = null;
  // Each begins somewhere else, or they would all run in step.
  let ran = hash32(`${link.from} ${link.to}`) % APART;
  let line: Line = [];
  let lengths: number[] = [];

  const far = (): number => (ends ? Math.hypot(ends[2] - ends[0], ends[3] - ends[1]) : 0);
  const grown = (): number => {
    const t = Math.min(1, Math.max(0, (since ?? 0) / GROW));
    return t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  };
  const place = (): void => {
    if (!boxes || !holds) return;
    const [a, b] = boxes;
    const next: typeof ends = [
      a.x + a.w * (0.5 + holds[0][0]),
      a.y + a.h * (0.5 + holds[0][1]),
      b.x + b.w * (0.5 + holds[1][0]),
      b.y + b.h * (0.5 + holds[1][1]),
    ];
    const was = ends;
    ends = next;
    const now = far();
    if (!was) usual = now;
    // From the bottom of one to the top of another it has little room to hang in.
    const rest = sagOf(next[2] - next[0], next[3] - next[1]) * (it.way[1] ? 0.6 : 1);
    const lower = Math.max(1, rest + (usual - now) * 0.4 * Math.min(1, Math.abs(next[2] - next[0]) / (now || 1)));
    if (was) sway.shift(next[0] - was[0], next[1] - was[1], next[2] - was[2], next[3] - was[3], lower - sag, now);
    sag = lower;
  };

  const it: Strand = {
    link,
    way,
    hold(a, b, ports) {
      boxes = [a, b];
      wanted = ports;
      holds ??= [
        [ports[0][0], ports[0][1]],
        [ports[1][0], ports[1][1]],
      ];
      place();
    },
    step(dt, calm) {
      if (!holds) return false;
      const { state = "idle", flow } = it.link;
      let moves = false;
      const share = calm ? 1 : 1 - Math.exp(-dt * 9);
      holds.forEach((hold, end) => {
        for (const axis of [0, 1] as const) {
          const gap = wanted[end][axis] - hold[axis];
          if (gap === 0) continue;
          hold[axis] = Math.abs(gap) < 0.002 ? wanted[end][axis] : hold[axis] + gap * share;
          moves = true;
        }
      });
      const gap = far() - usual;
      if (calm || Math.abs(gap) < 0.3) usual = far();
      else {
        usual += gap * (1 - Math.exp(-dt / 0.9));
        moves = true;
      }
      place();
      const broken = state === "failed" ? 1 : 0;
      if (calm) apart.at = broken;
      else if (spring(apart, broken, dt, 11, broken ? 0.3 : 0.8)) moves = true;
      if (sway.step(calm ? 0 : dt, far()) && !calm) moves = true;
      if (since !== null && since < GROW) {
        since += dt;
        moves = true;
      }
      const runs = (flow === true || flow === "back" || state === "busy") && !broken && !calm;
      if (runs) ran += dt * PACE * (state === "busy" ? 1.7 : 1);
      return moves || runs;
    },
    grow(calm, wait) {
      since ??= calm ? GROW : -wait;
    },
    brush(x, y, vx, vy) {
      if (it.link.state === "failed") return false;
      for (let i = 4; i < line.length - 4; i += 2) {
        if (Math.abs(line[i] - x) > 9 || Math.abs(line[i + 1] - y) > 9) continue;
        sway.brush(i / (line.length - 2), vx, vy);
        return true;
      }
      return false;
    },
    draw(shape) {
      if (!ends || since === null || since <= 0) return null;
      const [ax, ay, bx, by] = ends;
      line = lineOf(shape, ax, ay, bx, by, it.way, sag);
      if (shape !== "step") sway.bend(line, shape === "thread" ? 1 : 0.3);
      lengths = measure(line);
      const total = lengths[lengths.length - 1];
      const share = grown();
      const shown = total * share;
      const middle = pointAt(line, lengths, total / 2);
      const whole = apart.at < 0.001;
      const drops: [string, string, string] = ["", "", ""];
      let path = whole ? pathOf(line, lengths, 0, shown) : "";
      if (!whole && shape === "thread") {
        const back: Line = [];
        for (let i = line.length - 2; i >= 0; i -= 2) back.push(line[i], line[i + 1]);
        const lean = Math.sign(bx - ax) || 1;
        const halves = [
          [line, looseEnd(ax, ay, it.way, far(), lean)],
          [back, looseEnd(bx, by, [-it.way[0], -it.way[1]], far(), -lean)],
        ];
        for (const [from, to] of halves) {
          const half = to.map((n, i) => from[i] + (n - from[i]) * apart.at);
          path += pathOf(half, measure(half));
        }
      } else if (!whole) {
        const gap = Math.max(0, Math.min(17, total / 4) * apart.at);
        path = pathOf(line, lengths, 0, total / 2 - gap) + pathOf(line, lengths, total / 2 + gap);
      }

      const { state = "idle", flow } = it.link;
      if ((flow || state === "busy") && state !== "failed" && whole) {
        const count = Math.max(1, Math.round(total / (state === "busy" ? APART * 0.5 : APART)));
        const apartBy = (total + 40) / count;
        const isBack = flow === "back";
        for (let i = 0; i < count; i++) {
          // In the middle of its share, so that when nothing moves they lie evenly.
          const at = (ran + (i + 0.5) * apartBy) % (total + 40);
          [44, 22, 0.4].forEach((tail, n) => {
            const [from, to] = isBack ? [total - at, total - at + tail] : [at - tail, at];
            drops[n] += pathOf(line, lengths, from, Math.min(to, shown));
          });
        }
      }
      const knots: (readonly [number, number])[] = [[ax, ay]];
      if (share > 0.98 || !whole) knots.push([bx, by]);
      return { line: path, drops, knots, middle, grown: share };
    },
  };
  return it;
}
