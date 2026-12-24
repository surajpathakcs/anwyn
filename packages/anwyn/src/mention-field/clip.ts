// The names in a piece of text that's copied, for when it's pasted in a mention field again. Pure.
import type { Note, Placed } from "./note";

/** Anything else that's pasted into finds only the plain text beside it. */
export const TYPE = "application/x-anwyn-mentions";

/** The whole names between `start` and `end`, counted from there. Null if there are none. */
export function pack({ names }: Note, start: number, end: number): string | null {
  const inside = names.filter((name) => name.start >= start && name.end <= end);
  if (inside.length === 0) return null;
  return JSON.stringify(inside.map((name) => ({ ...name, start: name.start - start, end: name.end - start })));
}

function isName(one: unknown): one is Placed {
  if (typeof one !== "object" || one === null) return false;
  const { trigger, id, name, start, end } = one as Partial<Record<keyof Placed, unknown>>;
  if (typeof trigger !== "string" || typeof id !== "string" || typeof name !== "string" || name === "") return false;
  return Number.isInteger(start) && Number(start) >= 0 && end === Number(start) + trigger.length + name.length;
}

/** The names again, none of which can be trusted: any page can write this. Only those that `text` has in their place. */
export function unpack(data: string, text: string, triggers: readonly string[]): Placed[] {
  let all: unknown;
  try {
    all = JSON.parse(data);
  } catch {
    return [];
  }
  let done = 0;
  return (Array.isArray(all) ? all : []).filter(isName).flatMap(({ trigger, id, name, start, end }) => {
    if (start < done || !triggers.includes(trigger) || text.slice(start, end) !== trigger + name) return [];
    done = end;
    return [{ trigger, id, name, start, end }];
  });
}
