// What the playground on the docs page and the frame it shows agree on. Whatever arrives is checked here.

export const PICTURES = [
  { src: "/samples/p1018-wide.jpg", alt: "A narrow road curving below green cliffs under a pale, cloudy sky." },
  { src: "/samples/p1015-wide.jpg", alt: "A river through a deep valley between steep mountains." },
  { src: "/samples/p29-wide.jpg", alt: "High mountains above a valley." },
  { src: "/samples/p1043-wide.jpg", alt: "Granite cliffs and pine trees." },
] as const;

export const WORDS = {
  title: { initial: "The glen comes to you", max: 60 },
  words: { initial: "Stay where the road runs out.", max: 160 },
  link: { initial: "Read how it works", max: 40 },
} as const;

export const NUMBERS = {
  width: { initial: 60, min: 30, max: 100, step: 5 },
  corners: { initial: 1, min: 0, max: 4, step: 0.25 },
  length: { initial: 1.5, min: 0.25, max: 6, step: 0.25 },
  shade: { initial: 0.35, min: 0, max: 1, step: 0.05 },
} as const;

export type Settings = Record<keyof typeof WORDS | "picture", string> & Record<keyof typeof NUMBERS, number>;

export const FRAME = "/frames/approach";
export const READY = "approach:ready";
export const SETTINGS = "approach:settings";
export const PLAY = "approach:play";

/** Settings from anything at all: what is missing or wrong is left at its start. */
export function readSettings(input: unknown, origin: string): Settings {
  const from = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const words = (name: keyof typeof WORDS): string => {
    const value = from[name];
    return typeof value === "string" ? value.slice(0, WORDS[name].max) : WORDS[name].initial;
  };
  const number = (name: keyof typeof NUMBERS): number => {
    const { initial, min, max } = NUMBERS[name];
    const value = from[name];
    return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : initial;
  };
  const picture = from.picture;
  const allowed =
    typeof picture === "string" &&
    (PICTURES.some(({ src }) => src === picture) || (picture.length <= 200 && picture.startsWith(`blob:${origin}/`)));
  return {
    title: words("title"),
    words: words("words"),
    link: words("link"),
    picture: allowed ? picture : PICTURES[0].src,
    width: number("width"),
    corners: number("corners"),
    length: number("length"),
    shade: number("shade"),
  };
}

/** The settings that differ from the start, for an address. A picture of the visitor's own lasts as long as their page. */
export function toQuery(settings: Settings): string {
  const start = readSettings({}, "");
  const changed = Object.entries(settings).filter(([name, value]) => value !== start[name as keyof Settings]);
  return new URLSearchParams(changed.map(([name, value]) => [name, String(value)])).toString();
}

export function fromQuery(query: string, origin: string): Settings {
  const found: Record<string, string | number> = Object.fromEntries(new URLSearchParams(query));
  for (const name of Object.keys(NUMBERS)) if (found[name]) found[name] = Number(found[name]);
  return readSettings(found, origin);
}
