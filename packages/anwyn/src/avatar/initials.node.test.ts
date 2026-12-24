import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { initialsOf, TINTS, tintOf } from "./initials";

const cases: Record<string, string> = {
  "Ada Lovelace": "AL",
  Ada: "A",
  "ada lovelace": "AL",
  "  Ada   King   Lovelace ": "AL",
  "Dr. van der Berg": "B",
  "Dr. Who": "W",
  Dr: "D",
  "Vincent van Gogh": "VG",
  "Van Morrison": "VM",
  "Martin Luther King Jr.": "MK",
  "King, Jr.": "K",
  "Lovelace, Ada": "AL",
  "Jean-Luc Picard": "JP",
  "“Buzz” Aldrin": "BA",
  "Ada Lovelace (guest)": "AL",
  "(guest)": "G",
  "ada.lovelace@example.com": "AL",
  "Room 4": "R4",
  "Élodie Ångström": "ÉÅ",
  "E\u0301lodie": "É",
  ßeta: "ß",
  "Анна Каренина": "АК",
  李小龙: "李",
  "محمد علي": "م",
  "निशा शर्मा": "नि",
  "👩‍🍳": "👩‍🍳",
  "Ada 🦊": "A",
  "🦊 Fox": "F",
  "": "",
  "   ": "",
  "???": "",
};

describe("a name's initials", () => {
  for (const [name, want] of Object.entries(cases))
    it(JSON.stringify(name), () => assert.equal(initialsOf(name), want));

  it("are the same without Intl.Segmenter", () => {
    const { Segmenter } = Intl;
    Reflect.deleteProperty(Intl, "Segmenter");
    try {
      for (const [name, want] of Object.entries(cases)) assert.equal(initialsOf(name), want, name);
    } finally {
      Object.defineProperty(Intl, "Segmenter", { configurable: true, writable: true, value: Segmenter });
    }
  });
});

describe("a name's tint", () => {
  it("doesn't change with spaces or capitals", () => {
    assert.equal(tintOf("Ada Lovelace"), tintOf("  ada  lovelace "));
  });
  it("is spread evenly", () => {
    const counts = new Array<number>(TINTS).fill(0);
    for (let i = 0; i < 26 * 26; i++)
      counts[tintOf(`${String.fromCharCode(65 + (i % 26))}na ${String.fromCharCode(65 + Math.floor(i / 26))}oss`)]++;
    for (const count of counts) assert.ok(count > 70 && count < 160, counts.join());
  });
});

it("every tint can be read, light and dark", () => {
  const css = readFileSync(join(import.meta.dirname, "avatar.css"), "utf8");
  const colours = [...css.matchAll(/--anwyn-avatar-colour: (#\w{6});\s+--anwyn-avatar-ink: (#\w{6});/g)];
  assert.equal(colours.length, (TINTS + 1) * 2);
  for (const [, ground, ink] of colours) assert.ok(contrast(ground, ink) >= 4.5, `${ground} ${ink}`);
});

function contrast(a: string, b: string): number {
  const light = (hex: string): number => {
    const [r, g, blue] = [1, 3, 5].map((at) => {
      const c = parseInt(hex.slice(at, at + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
