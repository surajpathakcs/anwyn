// How a pane with rounded edges bends what's behind it, as a picture an svg filter can read. Pure: no DOM.

/**
 * RGBA bytes, `width` by `height`. Red is how far each pixel looks sideways and green how far down, with 128 for not
 * at all. The edge curves over like the side of a drop, so it looks a long way in; the middle is flat and looks
 * straight through.
 */
export function lensMap(width: number, height: number, radius: number, rim: number): Uint8ClampedArray<ArrayBuffer> {
  const map = new Uint8ClampedArray(width * height * 4);
  const r = Math.min(radius, width / 2, height / 2);
  for (let row = 0, i = 0; row < height; row++)
    for (let col = 0; col < width; col++, i += 4) {
      const x = col + 0.5 - width / 2;
      const y = row + 0.5 - height / 2;
      // Past the corner's middle, both ways. Along a straight side one of them is negative.
      const cx = Math.abs(x) - (width / 2 - r);
      const cy = Math.abs(y) - (height / 2 - r);
      const corner = cx > 0 && cy > 0;
      const out = corner ? Math.hypot(cx, cy) : Math.max(cx, cy);
      const near = Math.min(1, Math.max(0, 1 - (r - out) / rim)); // 1 at the very edge, 0 past the rim
      const bend = 1 - Math.sqrt(1 - near * near);
      const nx = corner ? cx / out : cx > cy ? 1 : 0;
      const ny = corner ? cy / out : cx > cy ? 0 : 1;
      map[i] = 128 - 127 * bend * nx * Math.sign(x);
      map[i + 1] = 128 - 127 * bend * ny * Math.sign(y);
      map[i + 2] = 128;
      map[i + 3] = 255;
    }
  return map;
}
