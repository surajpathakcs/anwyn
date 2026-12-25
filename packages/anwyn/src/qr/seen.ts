// The two colours as they really come out in the page: through whatever is see-through, to what's behind.
import { readCssColours } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { checkColours } from "./contrast";

export function checkSeen(root: HTMLElement): void {
  const code = readCssColours(root, ["--anwyn-qr-colour"]);
  if (!code) return;
  // The root's own background is the ground; the rest is what stands behind it.
  const layers: string[] = [];
  let pictured = false;
  let solid = false;
  for (let at: Element | null = root; at && !solid; at = at.parentElement) {
    const style = getComputedStyle(at);
    layers.unshift(style.backgroundColor);
    pictured ||= style.backgroundImage !== "none" && style.backgroundImage !== "";
    solid = isSolid(style.backgroundColor);
  }
  if (!solid && pictured) {
    warnOnce("qr-behind", "QR: the ground is see-through over a picture, so can't tell if the code can be read.");
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  // Under it all, the page's own canvas: white, unless the page says it is dark.
  const dark = getComputedStyle(document.documentElement).colorScheme === "dark";
  const paint = (colour: string): Uint8ClampedArray => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data;
  };
  let ground = paint(dark ? "#121212" : "#fff");
  for (const layer of layers) ground = paint(layer);
  checkColours(paint(`rgb(${code[0]} ${code[1]} ${code[2]} / ${code[3] / 255})`), ground);
  canvas.width = canvas.height = 0;
}

/** Computed colours are written with their alpha only when they have less than all of it. */
function isSolid(colour: string): boolean {
  if (colour === "transparent" || colour === "") return false;
  const alpha = /^rgba\((?:[^,]+,){3}([^)]+)\)$|\/\s*([\d.%]+)\)$/.exec(colour);
  const given = alpha?.[1] ?? alpha?.[2];
  return given === undefined || parseFloat(given) >= (given.includes("%") ? 100 : 1);
}
