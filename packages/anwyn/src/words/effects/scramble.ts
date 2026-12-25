// A combination lock. Every letter is on a wheel; they spin, slow down, and each clicks into its place.
import { DEG, clamp, easeInOutCubic, lerp } from "../../internal/math";
import { drumFor } from "../letters";
import { make, type Effect, type Part } from "../scene";

/** Degrees between two letters on a wheel. */
const APART = 58;

interface Wheel {
  way: string[];
  start: number;
  length: number;
  from: Part;
  to: Part;
  el: HTMLElement;
  glyphs: HTMLElement[];
  shown: string[];
}

/** How far round, from 0 to 1: up to speed at once, a long slowing down, a little too far, and back into the notch. */
export function spin(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const main = clamp(u / 0.86);
  const slow = 1 - (1 - main) ** 2.7;
  const lead = clamp(u / 0.18);
  const notch = u > 0.72 ? Math.sin(((u - 0.72) / 0.28) * Math.PI) * 0.2 : 0;
  return slow * (lead * (2 - lead)) + notch / 10;
}

export const effect: Effect = ({ layer, from, to, em, random }) => {
  const count = Math.max(from.parts.length, to.parts.length);
  const none = (near: Part): Part => ({ ...near, text: " " });
  let first = 0;
  const wheels: Wheel[] = [];
  for (let i = 0; i < count; i++) {
    const b = to.parts[i] ?? none(from.parts[i]);
    const a = from.parts[i] ?? none(b);
    if (!a.text.trim() && !b.text.trim()) continue;
    const drum = drumFor(b.text.trim() ? b.text : a.text);
    const turns = 5 + Math.floor(random() * 4) + Math.floor(i * 0.6);
    const at = Math.floor(random() * drum.length);
    // A joined script has whole words on its wheels, and nothing to look for in between.
    const single = a.text.length < 3 && b.text.length < 3;
    const between = single ? Array.from({ length: turns }, (_, k) => drum[(at + k * 5) % drum.length]) : [];
    const wheel = make(layer, "anwyn-words-wheel");
    wheel.style.height = `${String(b.h)}px`;
    first += 0.012 + random() * 0.02;
    wheels.push({
      way: [a.text, ...between, b.text],
      start: first,
      length: 0.75 + i * 0.075 + random() * 0.12,
      from: a,
      to: b,
      el: wheel,
      glyphs: Array.from({ length: 5 }, () => make(wheel, "anwyn-words-glyph")),
      shown: [],
    });
  }
  const radius = em * 0.86;
  // A wide letter passing through a narrow place is pressed a little, so that neighbours don't run into each other.
  const widths = new Map<string, number>();
  const ruler = make(layer, "anwyn-words-wheel");
  for (const letter of new Set(wheels.flatMap((w) => w.way))) {
    const glyph = make(ruler, "anwyn-words-glyph", letter);
    widths.set(letter, glyph.getBoundingClientRect().width);
  }
  ruler.remove();
  return {
    length: Math.max(...wheels.map((w) => w.start + w.length), 0.1),
    draw(t) {
      for (const wheel of wheels) {
        const { way, glyphs, shown } = wheel;
        const u = clamp((t - wheel.start) / wheel.length);
        const at = spin(u) * (way.length - 1);
        const slide = easeInOutCubic(clamp(u * 1.5));
        const x = lerp(wheel.from.x + wheel.from.w / 2, wheel.to.x + wheel.to.w / 2, slide);
        const y = lerp(wheel.from.y, wheel.to.y, slide);
        const room = lerp(wheel.from.w, wheel.to.w, slide);
        wheel.el.style.transform = `translate(${String(x)}px, ${String(y)}px) translateX(-50%)`;
        // The soft edge of its window is only there while it turns: a tall letter at rest is whole.
        wheel.el.style.setProperty("--anwyn-words-soft", String(fade(u)));
        const near = Math.round(at);
        glyphs.forEach((glyph, k) => {
          const i = near + k - 2;
          const angle = (i - at) * APART;
          const hidden = i < 0 || i >= way.length || Math.abs(angle) > 84;
          // At rest there is one letter: the others are only seen while the wheel turns.
          const seen = i === near && (u <= 0 || u >= 1) ? 1 : Math.cos(angle * DEG) ** 2.2 * (i === near ? 1 : fade(u));
          glyph.style.opacity = hidden ? "0" : String(seen);
          if (hidden) return;
          if (shown[k] !== way[i]) glyph.textContent = shown[k] = way[i];
          const pressed = i === 0 || i === way.length - 1 ? 1 : clamp(room / (widths.get(way[i]) ?? room), 0.62, 1);
          glyph.style.transform = `translate(-50%, ${String(Math.sin(angle * DEG) * radius)}px) scale(${String(pressed)}, ${String(Math.cos(angle * DEG) ** 0.8)})`;
        });
      }
    },
  };
};

const fade = (u: number): number => clamp(u * 12) * clamp((1 - u) * 5);
