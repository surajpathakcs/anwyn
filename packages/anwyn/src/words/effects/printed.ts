// What a canvas has to know to print a word as the page does.
import type { Part } from "../scene";

/** Runs of letters on one line, so that they keep their kerning when drawn. */
export function runs(parts: readonly Part[]): { text: string; x: number; y: number }[] {
  const out: { text: string; x: number; y: number }[] = [];
  let open = false;
  for (const { text, x, y } of parts) {
    const last = out.at(-1);
    if (!text.trim()) open = false;
    else if (open && last && Math.abs(last.y - y) < 2) {
      last.text += text;
      last.x = Math.min(last.x, x);
    } else {
      out.push({ text, x, y });
      open = true;
    }
  }
  return out;
}

export function cased(text: string, transform: string): string {
  return transform === "uppercase" ? text.toUpperCase() : transform === "lowercase" ? text.toLowerCase() : text;
}

export function colourOf(ctx: CanvasRenderingContext2D, colour: string): [number, number, number] {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  ctx.clearRect(0, 0, 1, 1);
  return [r, g, b];
}
