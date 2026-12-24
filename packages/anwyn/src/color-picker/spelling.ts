// Reads and writes colours as CSS spells them. Pure.
import { clamp } from "../internal/math";
import { fromHsl, fromOklch, fromRgb, toHsl, toOklch, toRgb, type Hsva } from "./colour";
import type { ColorFormat } from "./types";

const TURN: Record<string, number> = { "": 1, deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
const NUMBER = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)$/;

/** A number, or a percentage of `whole`. Null if it's neither. */
function amount(text: string, whole: number): number | null {
  if (text === "none") return 0;
  const found = NUMBER.exec(text);
  if (!found || (found[2] !== "" && found[2] !== "%")) return null;
  return found[2] ? (Number(found[1]) / 100) * whole : Number(found[1]);
}

function angle(text: string): number | null {
  if (text === "none") return 0;
  const found = NUMBER.exec(text);
  return found && found[2] in TURN ? Number(found[1]) * TURN[found[2]] : null;
}

function readHex(digits: string): Hsva | null {
  if (!/^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(digits)) return null;
  const long = digits.length < 6 ? digits.replace(/./g, "$&$&") : digits;
  const [r, g, b, a = 255] = (long.match(/../g) ?? []).map((pair) => parseInt(pair, 16));
  return fromRgb([r / 255, g / 255, b / 255], a / 255);
}

/** The four parts of a function: "1 2 3 / 4", or the old "1, 2, 3, 4". */
function partsOf(inside: string): string[] | null {
  const parts = inside.includes(",")
    ? inside.split(",").map((part) => part.trim())
    : inside.replace("/", " / ").trim().split(/\s+/);
  if (!inside.includes(",") && parts.length > 3 && parts.splice(3, 1)[0] !== "/") return null;
  return (parts.length === 3 || parts.length === 4) && !parts.includes("/") ? parts : null;
}

/** Reads any CSS spelling of hex, rgb, hsl or oklch, and hex without its "#". Null if it's something else. */
export function parse(text: string): Hsva | null {
  const said = text.trim().toLowerCase();
  const found = /^(rgb|hsl|oklch)a?\s*\(([^()]*)\)$/.exec(said);
  if (!found) return readHex(said.replace(/^#/, ""));
  const parts = partsOf(found[2]);
  if (!parts) return null;
  const a = amount(parts[3] ?? "1", 1);
  if (a === null) return null;
  const alpha = clamp(a);

  if (found[1] === "rgb") {
    const [r, g, b] = parts.map((part) => amount(part, 255));
    if (r === null || g === null || b === null) return null;
    return fromRgb([clamp(r / 255), clamp(g / 255), clamp(b / 255)], alpha);
  }
  if (found[1] === "hsl") {
    const [h, s, l] = [angle(parts[0]), amount(parts[1], 100), amount(parts[2], 100)];
    return h === null || s === null || l === null ? null : fromHsl(h, clamp(s / 100), clamp(l / 100), alpha);
  }
  const [l, c, h] = [amount(parts[0], 1), amount(parts[1], 0.4), angle(parts[2])];
  return l === null || c === null || h === null ? null : fromOklch({ l, c: Math.max(0, c), h }, alpha);
}

const round = (x: number, places: number): number => Number(x.toFixed(places));
const pair = (x: number): string =>
  Math.round(clamp(x) * 255)
    .toString(16)
    .padStart(2, "0");

/** Writes it in one format, in the new spelling. An alpha of 1 is left out. */
export function write(colour: Hsva, format: ColorFormat): string {
  const a = round(colour.a, 2);
  const end = a < 1 ? ` / ${a})` : ")";
  const rgb = toRgb(colour);
  if (format === "hex") return `#${[...rgb, colour.a].map(pair).join("")}`.replace(/^(.{7})ff$/, "$1");
  if (format === "rgb") return `rgb(${rgb.map((x) => Math.round(x * 255)).join(" ")}${end}`;
  if (format === "hsl") {
    const { h, s, l } = toHsl(colour);
    return `hsl(${round(h, 1) % 360} ${round(s * 100, 1)}% ${round(l * 100, 1)}%${end}`;
  }
  const { l, c, h } = toOklch(rgb);
  return `oklch(${round(l * 100, 1)}% ${round(c, 4)} ${round(h, 1) % 360}${end}`;
}
