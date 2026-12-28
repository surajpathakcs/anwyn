// The cuts of the motion film. A drag never ends in its own picture: it pushes the whole frame along, and the next
// component comes in on the same movement. Times are in seconds, and tools/films/motion.mjs moves the hand to them.

export type Way = "right" | "left" | "up" | "in" | "fall";

export interface Shot {
  id: string;
  /** The middle of the cut into it. */
  at: number;
  /** How it comes in. */
  way: Way;
  /** How it leans, in degrees, and how fast it creeps nearer. */
  lean?: number;
}

export const shots: Shot[] = [
  { id: "slide", at: -1, way: "right", lean: -2.5 },
  { id: "switch", at: 1.02, way: "right", lean: 2 },
  { id: "slider", at: 1.95, way: "in", lean: -1.5 },
  { id: "compare", at: 3.2, way: "right" },
  { id: "carousel", at: 4.62, way: "left", lean: -2 },
  { id: "swipe", at: 6.17, way: "left", lean: 1.5 },
  { id: "sort", at: 7.27, way: "left", lean: -1.5 },
  { id: "count", at: 8.82, way: "up" },
  { id: "globe", at: 9.67, way: "up" },
  { id: "sign", at: 11.2, way: "fall" },
];
/** When the number starts to climb, and when the name line comes. */
export const COUNT = 8.8;
export const END = 14.2;

const BEFORE = 0.17;
const AFTER = 0.5;

/** 0 to 1 through a cut: quickest exactly on it, then a long soft landing. */
function cut(t: number, at: number, long = 1): number {
  const u = (t - at) / long;
  if (u <= -BEFORE) return 0;
  if (u >= AFTER) return 1;
  return u < 0 ? 0.5 * ((u + BEFORE) / BEFORE) ** 3 : 1 - 0.5 * (1 - u / AFTER) ** 8.8;
}

/** `side` is 1 for the picture leaving and -1 for the one arriving. */
function place(way: Way, part: number, side: 1 | -1): { x: number; y: number; scale: number; alpha: number } {
  const gone = side === 1 ? part : part - 1;
  if (way === "in")
    return {
      x: 0,
      y: 0,
      scale: side === 1 ? 1 + part * 5 : 0.35 + part * 0.65,
      alpha: side === 1 ? 1 - part * 2 : part * 2 - 0.4,
    };
  if (way === "fall")
    return { x: 0, y: 0, scale: side === 1 ? 1 - part * 0.55 : 1, alpha: side === 1 ? 1 - part * 1.5 : part * 2 - 1 };
  const [dx, dy] = way === "right" ? [1, 0] : way === "left" ? [-1, 0] : [0, -1];
  return { x: dx * gone * 2050, y: dy * gone * 1180, scale: 1, alpha: 1 };
}

export function direct(count: () => void): () => void {
  const film = document.querySelector<HTMLElement>(".motion")!;
  const sections = shots.map(({ id }) => document.getElementById(`motion-${id}`)!);
  const blur = document.querySelector("#motion-blur feGaussianBlur")!;
  let counted = false;

  const show = (t: number): void => {
    let fast = 0;
    let along = "right" as Way;
    shots.forEach((shot, at) => {
      const next = shots[at + 1] as Shot | undefined;
      const long = (way: Way): number => (way === "fall" ? 1.6 : 1);
      const come = at ? cut(t, shot.at, long(shot.way)) : 1;
      const go = next ? cut(t, next.at, long(next.way)) : 0;
      const section = sections[at];
      const on = come > 0 && go < 1;
      section.toggleAttribute("data-on", on);
      if (!on) return;
      const here = go > 0 && next ? place(next.way, go, 1) : place(shot.way, come, -1);
      const since = t - Math.max(shot.at, 0);
      const scale = here.scale * (shot.id === "sign" ? 1 : 1 + since * 0.028);
      const lean = (shot.lean ?? 0) * Math.max(0, 1 - since * 0.55);
      section.style.transform = `translate(${here.x}px, ${here.y}px) scale(${scale}) rotate(${lean}deg)`;
      section.style.opacity = String(Math.min(1, Math.max(0, here.alpha)));
      if (at && come < 1) {
        fast = Math.max(fast, (cut(t + 0.004, shot.at) - cut(t - 0.004, shot.at)) / 0.008 / 9);
        along = shot.way;
      }
    });
    // A lens can't keep up with a push this quick: it smears along the way it goes.
    const soft = along === "in" || along === "fall" || fast < 0.06 ? 0 : fast * 34;
    blur.setAttribute("stdDeviation", along === "up" ? `0 ${soft}` : `${soft} 0`);
    film.style.setProperty("--smear", soft ? "url(#motion-blur)" : "none");
    film.toggleAttribute("data-end", t > END);
    if (t > COUNT && !counted) {
      counted = true;
      count();
    }
  };

  let began: number | null = null;
  let frame = 0;
  const run = (): void => {
    if (began !== null) show((performance.now() - began) / 1000);
    frame = requestAnimationFrame(run);
  };
  show(0);
  run();
  Object.assign(window, {
    action: (from = 0) => (began = performance.now() - from * 1000),
    showAt: (t: number) => ((began = null), show(t)),
  });
  return () => cancelAnimationFrame(frame);
}
