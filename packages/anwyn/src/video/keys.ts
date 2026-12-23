// What each key does to a film. Pure: no DOM.

export type Act =
  | { do: "toggle" | "mute" | "captions" | "full" }
  | { do: "skip" | "volume"; by: number }
  /** Goes to a share of the whole, 0 to 1. */
  | { do: "go"; to: number };

const ACTS: Record<string, Act> = {
  " ": { do: "toggle" },
  k: { do: "toggle" },
  ArrowLeft: { do: "skip", by: -5 },
  ArrowRight: { do: "skip", by: 5 },
  j: { do: "skip", by: -10 },
  l: { do: "skip", by: 10 },
  ArrowUp: { do: "volume", by: 0.1 },
  ArrowDown: { do: "volume", by: -0.1 },
  m: { do: "mute" },
  c: { do: "captions" },
  f: { do: "full" },
  Home: { do: "go", to: 0 },
  End: { do: "go", to: 1 },
};

export function actFor(key: string): Act | undefined {
  if (/^\d$/.test(key)) return { do: "go", to: Number(key) / 10 };
  const name = key.length === 1 ? key.toLowerCase() : key;
  return Object.hasOwn(ACTS, name) ? ACTS[name] : undefined;
}
