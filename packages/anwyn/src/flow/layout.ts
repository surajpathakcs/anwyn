// Gives each step a place: in ranks along the flow, near what it's joined to, and never on top of another. Pure.
import type { FlowLine } from "./types";

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Joint {
  from: string;
  to: string;
}

const ALONG = 96;
const BESIDE = 28;

/** The lines that go forward: one that closes a circle is left out, or no step could come first. */
function forward(ids: readonly string[], lines: readonly Joint[]): Map<string, string[]> {
  const next = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const { from, to } of lines) if (from !== to && next.has(to)) next.get(from)?.push(to);
  const seen = new Map<string, "open" | "closed">();
  const kept = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const root of ids) {
    if (seen.has(root)) continue;
    seen.set(root, "open");
    // A stack of its own, so that a chain of thousands doesn't run out of the browser's.
    const stack = [{ id: root, at: 0 }];
    while (stack.length) {
      const top = stack[stack.length - 1];
      const to = next.get(top.id)?.[top.at++];
      if (to === undefined) {
        seen.set(top.id, "closed");
        stack.pop();
      } else if (seen.get(to) !== "open") {
        kept.get(top.id)?.push(to);
        if (!seen.has(to)) {
          seen.set(to, "open");
          stack.push({ id: to, at: 0 });
        }
      }
    }
  }
  return kept;
}

function ranksOf(ids: readonly string[], next: Map<string, string[]>): string[][] {
  const waits = new Map<string, number>(ids.map((id) => [id, 0]));
  for (const list of next.values()) for (const to of list) waits.set(to, (waits.get(to) ?? 0) + 1);
  const rank = new Map<string, number>();
  const ready = ids.filter((id) => waits.get(id) === 0);
  for (const id of ready) rank.set(id, 0);
  // It grows as it goes: each step is added once everything before it is placed.
  for (const id of ready) {
    for (const to of next.get(id) ?? []) {
      rank.set(to, Math.max(rank.get(to) ?? 0, (rank.get(id) ?? 0) + 1));
      const left = (waits.get(to) ?? 1) - 1;
      waits.set(to, left);
      if (left === 0) ready.push(to);
    }
  }
  const ranks: string[][] = [];
  for (const id of ids) (ranks[rank.get(id) ?? 0] ??= []).push(id);
  return ranks;
}

const mean = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0) / values.length;

/** Where each would like to be, moved apart as little as it takes, in the order given. */
function spread(wanted: readonly number[], sizes: readonly number[]): number[] {
  // Neighbours that push each other become one block, which stands at the mean of what they wanted.
  const blocks: { sum: number; count: number; size: number }[] = [];
  const startOf = (block: { sum: number; count: number }): number => block.sum / block.count;
  wanted.forEach((middle, i) => {
    let block = { sum: middle - sizes[i] / 2, count: 1, size: sizes[i] + BESIDE };
    for (let last = blocks.at(-1); last && startOf(last) + last.size > startOf(block); last = blocks.at(-1)) {
      blocks.pop();
      block = {
        sum: last.sum + block.sum - block.count * last.size,
        count: last.count + block.count,
        size: last.size + block.size,
      };
    }
    blocks.push(block);
  });
  const middles: number[] = [];
  for (const block of blocks) {
    let at = startOf(block);
    for (const size of sizes.slice(middles.length, middles.length + block.count)) {
      middles.push(at + size / 2);
      at += size + BESIDE;
    }
  }
  return middles;
}

export function layout(
  ids: readonly string[],
  lines: readonly Joint[],
  sizeOf: (id: string) => Size,
  direction: "right" | "down",
): Map<string, Point> {
  const isRight = direction === "right";
  const along = (id: string): number => (isRight ? sizeOf(id).width : sizeOf(id).height);
  const beside = (id: string): number => (isRight ? sizeOf(id).height : sizeOf(id).width);
  const next = forward(ids, lines);
  const before = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const [from, list] of next) for (const to of list) before.get(to)?.push(from);
  const ranks = ranksOf(ids, next);

  // To and fro: each rank is put in the order of what it's joined to in the one before, then in the one after.
  const middle = new Map<string, number>();
  const place = (rank: string[], near: Map<string, string[]> | null): void => {
    const wish = new Map(
      rank.map((id, i) => {
        const joined = (near?.get(id) ?? []).flatMap((other) => middle.get(other) ?? []);
        return [id, joined.length ? mean(joined) : (middle.get(id) ?? i * (beside(id) + BESIDE))];
      }),
    );
    const at = (id: string): number => wish.get(id) ?? 0;
    // Equal wishes keep the order they had.
    rank.sort((a, b) => at(a) - at(b) || (middle.get(a) ?? 0) - (middle.get(b) ?? 0));
    spread(rank.map(at), rank.map(beside)).forEach((value, i) => middle.set(rank[i], value));
  };
  for (let round = 0; round < 6; round++) {
    ranks.forEach((rank, i) => place(rank, i ? before : round ? next : null));
    if (round < 5) for (let i = ranks.length - 2; i >= 0; i--) place(ranks[i], next);
  }

  const places = new Map<string, Point>();
  let from = 0;
  const top = Math.min(0, ...ids.map((id) => (middle.get(id) ?? 0) - beside(id) / 2));
  for (const rank of ranks) {
    const depth = Math.max(...rank.map(along));
    for (const id of rank) {
      const a = Math.round(from + (depth - along(id)) / 2);
      const b = Math.round((middle.get(id) ?? 0) - beside(id) / 2 - top);
      places.set(id, isRight ? { x: a, y: b } : { x: b, y: a });
    }
    from += depth + ALONG;
  }
  return places;
}

export const lineId = ({ id, from, to }: FlowLine): string => id ?? `${from}→${to}`;
