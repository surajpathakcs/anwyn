// The default words, and lengths of time written and said.
import type { EmbedLabels } from "./types";

const parts = (seconds: number): [number, number, number] => {
  const all = Math.max(0, Math.round(seconds));
  return [Math.floor(all / 3600), Math.floor(all / 60) % 60, all % 60];
};
const two = (n: number): string => String(n).padStart(2, "0");

/** As on the picture: "2:14", "1:02:03". */
export function write(seconds: number): string {
  const [h, m, s] = parts(seconds);
  return h > 0 ? `${String(h)}:${two(m)}:${two(s)}` : `${String(m)}:${two(s)}`;
}

/** As people say it: "2 minutes 14 seconds". */
export function say(seconds: number): string {
  const [h, m, s] = parts(seconds);
  const one = (n: number, unit: string): string => (n > 0 ? `${String(n)} ${unit}${n === 1 ? "" : "s"}` : "");
  return [one(h, "hour"), one(m, "minute"), one(s, "second")].filter(Boolean).join(" ");
}

export const ENGLISH: EmbedLabels = {
  open: (title, length) => `Play ${title}${length ? `, ${length}` : ""}`,
  again: (title) => `Play ${title} again`,
  close: "Close",
  watch: (title) => `Watch ${title}`,
  spoken: say,
};
