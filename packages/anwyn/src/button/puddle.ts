// The outline of something liquid seen from above. Pure: no DOM.

/** Enough points for the tightest wave below, and few enough to draw in every frame. */
const POINTS = 80;

/** How far the edge is out at an angle, from about -1 to 1: three waves that run round it, each at a pace of its own. */
const wave = (angle: number, time: number): number =>
  0.5 * Math.sin(3 * angle + 2.3 * time) +
  0.32 * Math.sin(5 * angle - 3.1 * time + 1) +
  0.18 * Math.sin(7 * angle + 4.3 * time + 2);

/** The same for a place: ripples about `grain` long, which don't stretch as the puddle grows. */
const ripple = (x: number, y: number, grain: number, time: number): number => {
  const [a, b] = [(x / grain) * Math.PI * 2, (y / grain) * Math.PI * 2];
  return 0.6 * Math.sin(1.05 * b + 0.35 * a + 5.2 * time) + 0.4 * Math.sin(1.7 * b - 0.5 * a - 6.7 * time + 2);
};

/**
 * A closed path round (x, y), about `radius` away. `rough` is how high its waves are, as a share of its radius, and
 * `grain` how long its ripples are, in pixels.
 */
export function puddle(x: number, y: number, radius: number, rough: number, time: number, grain: number): string {
  const at = (i: number): [number, number] => {
    const angle = (i / POINTS) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const far =
      radius * (1 + 0.6 * rough * wave(angle, time)) +
      1.5 * rough * Math.min(radius, grain) * ripple(x + cos * radius, y + sin * radius, grain, time);
    return [x + cos * far, y + sin * far];
  };
  const show = (n: number): string => n.toFixed(1);
  // From the middle between two points to the next middle, bent towards the point: no corner anywhere.
  let [px, py] = at(0);
  let [nx, ny] = at(1);
  let path = `M${show((px + nx) / 2)} ${show((py + ny) / 2)}`;
  for (let i = 1; i <= POINTS; i++) {
    [px, py] = [nx, ny];
    [nx, ny] = at(i + 1);
    path += `Q${show(px)} ${show(py)} ${show((px + nx) / 2)} ${show((py + ny) / 2)}`;
  }
  return `${path}Z`;
}

/** How far the furthest corner of a box is from a point in it. */
export const furthest = (x: number, y: number, width: number, height: number): number =>
  Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
