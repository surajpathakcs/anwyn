// Times, chapters and shapes. Pure: no DOM.
import type { VideoChapter } from "./types";

const two = (n: number): string => String(n).padStart(2, "0");

/** "1:05", or "0:01:05" beside a film of hours, so that a row of them never changes width. */
export function write(seconds: number, length = seconds): string {
  const s = Math.floor(Math.max(0, seconds || 0));
  const rest = two(s % 60);
  const minutes = Math.floor(s / 60);
  if (length >= 3600) return `${String(Math.floor(minutes / 60))}:${two(minutes % 60)}:${rest}`;
  return `${length >= 600 ? two(minutes) : String(minutes)}:${rest}`;
}

const some = (n: number, unit: string): string => (n > 0 ? `${String(n)} ${unit}${n === 1 ? "" : "s"}` : "");

/** "1 minute 5 seconds". */
export function say(seconds: number): string {
  const s = Math.floor(Math.max(0, seconds || 0));
  const parts = [some(Math.floor(s / 3600), "hour"), some(Math.floor(s / 60) % 60, "minute"), some(s % 60, "second")];
  return parts.filter(Boolean).join(" ") || "0 seconds";
}

export interface Part {
  title: string;
  from: number;
  to: number;
}

/** The film cut at its chapters, from 0 to its end. One untitled part without any. */
export function partsOf(chapters: readonly VideoChapter[], length: number): Part[] {
  const starts = chapters.filter(({ at }) => at >= 0 && at < length).sort((a, b) => a.at - b.at);
  if (starts.length === 0 || starts[0].at > 0) starts.unshift({ at: 0, title: "" });
  return starts.map(({ at, title }, i) => ({ title, from: at, to: starts[i + 1]?.at ?? length }));
}

export const partAt = (parts: readonly Part[], at: number): Part | undefined =>
  parts.findLast((part) => part.from <= at) ?? parts[0];

/** Drawn to the start of a chapter if one is within `reach` seconds. */
export function snap(at: number, parts: readonly Part[], reach: number): number {
  const near = parts.find(({ from }) => from > 0 && Math.abs(from - at) <= reach);
  return near ? near.from : at;
}

/** "16 / 9" or "1.5" as a number. */
export function ratioOf(ratio: string): number {
  const [w, h = 1] = ratio.split("/").map(Number);
  const share = w / h;
  return share > 0 && Number.isFinite(share) ? share : 16 / 9;
}
