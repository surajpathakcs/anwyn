/**
 * Resolves CSS colour variables, as computed on `host`, to RGBA bytes: 4 per name, in order. Works for
 * any colour syntax the browser knows (hex, rgb(), oklab(), color-mix(), light-dark(), currentColor),
 * because the browser resolves it on a probe element and a 1 × 1 canvas converts it to sRGB bytes.
 * A variable that isn't set comes back as transparent black. Null without a 2D context (jsdom).
 */
export function readCssColours(host: HTMLElement, names: readonly string[]): Uint8ClampedArray | null {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  host.appendChild(probe);
  const out = new Uint8ClampedArray(names.length * 4);
  try {
    names.forEach((name, i) => {
      probe.style.color = `var(${name}, rgb(0 0 0 / 0))`;
      const resolved = getComputedStyle(probe).color;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgb(0 0 0 / 0)";
      ctx.fillStyle = resolved;
      ctx.fillRect(0, 0, 1, 1);
      out.set(ctx.getImageData(0, 0, 1, 1).data, i * 4);
    });
  } finally {
    probe.remove();
    canvas.width = 0;
    canvas.height = 0;
  }
  return out;
}

/** A unitless number from a CSS variable on `host`, or `fallback` if unset or not a number. */
export function readCssNumber(host: HTMLElement, name: string, fallback: number): number {
  const value = parseFloat(getComputedStyle(host).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}
