export interface Brand {
  colour?: string;
  /** What is written on the colour. */
  ink?: string;
  /** In pixels. */
  round?: number;
}

/** One lightness for every hue, dark enough for white words and light enough for a dark page. */
export const hueColour = (hue: number): Required<Pick<Brand, "colour" | "ink">> => ({
  colour: hexOf(pixelOf(`oklch(0.55 0.15 ${String(hue)})`)),
  ink: "#ffffff",
});

/** The colour that was typed, or null while it isn't one. */
export function brandOf(typed: string): string | null {
  const value = typed.trim();
  const colour = /^([\da-f]{3}|[\da-f]{6})$/i.test(value) ? `#${value}` : value;
  // Words such as "inherit" are allowed by CSS, but aren't colours.
  return CSS.supports("color", colour) &&
    !/^(inherit|initial|unset|revert|revert-layer|currentcolor|transparent)$|var\(/i.test(colour)
    ? colour
    : null;
}

/** Any colour as red, green and blue, by painting one dot with it. */
function pixelOf(colour: string): number[] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d");
  if (!pen) return [0, 0, 0];
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
}

const hexOf = (rgb: number[]): string => `#${rgb.map((part) => part.toString(16).padStart(2, "0")).join("")}`;

/** Black or white, whichever is easier to read on it. */
export function inkOn(colour: string): string {
  const [r, g, b] = pixelOf(colour).map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#111111" : "#ffffff";
}

const linesOf = ({ colour, ink, round }: Brand): [string, string][] => [
  ...(colour && ink
    ? ([
        ["--anwyn-brand", colour],
        ["--anwyn-brand-ink", ink],
      ] as [string, string][])
    : []),
  ...(round === undefined ? [] : ([["--anwyn-radius", `${String(round)}px`]] as [string, string][])),
];

export function cssOf(brand: Brand): string {
  const lines = linesOf(brand);
  return lines.length
    ? `:root {\n${lines.map(([name, value]) => `  ${name}: ${value};`).join("\n")}\n}`
    : ":root {\n  /* Move something */\n}";
}

const names = ["--anwyn-brand", "--anwyn-brand-ink", "--anwyn-radius"];

/** Gives a page inside this one what is set here. */
export function dress(frame: HTMLIFrameElement): void {
  const inside = frame.contentDocument?.documentElement;
  const here = document.documentElement.style;
  for (const name of names) {
    const value = here.getPropertyValue(name);
    if (value) inside?.style.setProperty(name, value);
    else inside?.style.removeProperty(name);
  }
}

/** Sets it on this page and on the ones running inside it. What comes back takes it off again. */
export function paint(brand: Brand): () => void {
  const here = document.documentElement.style;
  const dressAll = () => document.querySelectorAll<HTMLIFrameElement>("iframe[data-brand]").forEach(dress);
  for (const [name, value] of linesOf(brand)) here.setProperty(name, value);
  dressAll();
  return () => {
    for (const name of names) here.removeProperty(name);
    dressAll();
  };
}
