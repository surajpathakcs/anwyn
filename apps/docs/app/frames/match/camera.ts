import { at, cuts, GREEN, NAME, type Cut } from "./cuts";

/** The middle of something on the screen, and its size. */
interface Box {
  x: number;
  y: number;
  wide: number;
  tall: number;
}

/** How long the camera takes from the matched shape to the whole component. */
const BACK = 0.4;
/** Where the middle of a component comes to rest: a little high, over its name. */
const REST = 478;
/** Where on a shape the pointer waits, in heights of it from the middle. */
const WAIT = [0.17, 0.2];

const smooth = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
const part = (t: number, from: number, long: number): number => smooth(Math.min(1, Math.max(0, (t - from) / long)));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Where something is drawn. The gliding marks are a full row cut down to a pill, so the cut is what counts. */
function box(element: Element): Box {
  const { left, top, width, height } = element.getBoundingClientRect();
  const cut = /^inset\(([^)]*?)(?: round .*)?\)$/.exec(getComputedStyle(element).clipPath)?.[1].trim().split(/\s+/);
  if (!cut) return { x: left + width / 2, y: top + height / 2, wide: width, tall: height };
  const zoom = width / (element as HTMLElement).offsetWidth;
  const side = (n: number, full: number): number => {
    const said = cut[n] ?? cut[n - 2] ?? cut[0];
    return said.endsWith("%") ? (parseFloat(said) / 100) * full : parseFloat(said) * zoom;
  };
  const [up, right, down, start] = [side(0, height), side(1, width), side(2, height), side(3, width)];
  const [wide, tall] = [width - start - right, height - up - down];
  return { x: left + start + wide / 2, y: top + up + tall / 2, wide, tall };
}

export function direct(): () => void {
  const film = document.querySelector<HTMLElement>(".match")!;
  const name = document.querySelector<HTMLElement>(".match-name")!;
  const end = document.querySelector<HTMLElement>(".match-end")!;
  const leaves = [...document.querySelectorAll<HTMLElement>(".match-leaves")];
  const shots = cuts.map((cut) => document.getElementById(`match-${cut.id}`)!);

  const hand = { x: 1000, y: 520, down: false, on: true };
  /** Where the pointer took hold. What it drags moves with it, so that can't be asked later. */
  let held = [0, 0];
  /** The camera, and the sizes this shot begins and ends with. `matched` is the shape it took over. */
  const now = { shot: -1, scale: 1, x: 0, y: 0, first: 1, last: 1 };
  let matched: Box = { x: innerWidth / 2, y: REST, wide: 0, tall: 600 };

  /** A part of the shot that's up, in the component's own pixels. */
  const find = (shot: HTMLElement, on: string): Box => {
    const found = box(shot.querySelector(on)!);
    return {
      x: (found.x - innerWidth / 2 - now.x) / now.scale,
      y: (found.y - innerHeight / 2 - now.y) / now.scale,
      wide: found.wide / now.scale,
      tall: found.tall / now.scale,
    };
  };

  const enter = (which: number): void => {
    const [cut, shot] = [cuts[which], shots[which]];
    const before = cuts[now.shot];
    if (before && which > 0) matched = box(shots[now.shot].querySelector(before.out ?? before.on)!);
    shots.forEach((other) => other.toggleAttribute("data-on", other === shot));
    shot.style.transform = "translate(0px, 0px) scale(1)";
    Object.assign(now, { shot: which, scale: 1, x: 0, y: 0 });
    now.first = matched.tall / find(shot, cut.on).tall;
    const whole = find(shot, cut.whole ?? cut.on);
    now.last = Math.min(cut.fit[0] / whole.wide, cut.fit[1] / whole.tall);
    name.textContent = cut.name;
  };

  const point = (cut: Cut, shot: HTMLElement, local: number): void => {
    const waits = box(shot.querySelector(cut.on)!);
    let [x, y] = [waits.x + WAIT[0] * waits.tall, waits.y + WAIT[1] * waits.tall];
    if (hand.down && cut.hand?.length === 1) [x, y] = held;
    for (const move of cut.hand ?? []) {
      const to = box(shot.querySelector(move.on)!);
      const way = part(local, move.from, move.at - move.from);
      x = mix(x, to.x + (move.x - 0.5) * to.wide, way);
      y = mix(y, to.y + (move.y - 0.5) * to.tall, way);
    }
    const down = cut.press !== undefined && local >= cut.press[0] && local < cut.press[1];
    if (down && !hand.down) held = [x, y];
    Object.assign(hand, { x, y, down, on: !cut.bare && !(cut.id === "copy" && local > 0.62) });
  };

  const show = (t: number): void => {
    const which = Math.max(
      0,
      cuts.findLastIndex((cut) => t >= cut.from),
    );
    if (now.shot !== which) enter(which);
    const [cut, shot] = [cuts[which], shots[which]];
    const local = t - cut.from;

    const way = part(local, 0.03, cut.id === "button" ? 0.8 : BACK);
    const [shape, whole] = [find(shot, cut.on), find(shot, cut.whole ?? cut.on)];
    const leaving = cut.id === "copy" ? part(t, NAME, 0.7) : 0;
    const last = now.last * (1 + Math.max(0, local - 0.1) * 0.012) * mix(1, 0.58, leaving);
    const scale = Math.exp(mix(Math.log(now.first), Math.log(last), way));
    // The shape is what's followed, from where it was matched to where it belongs in the whole.
    const x = mix(matched.x, innerWidth / 2 + (shape.x - whole.x) * last, way) - innerWidth / 2;
    const y = mix(matched.y, REST + leaving * 255 + (shape.y - whole.y) * last, way) - innerHeight / 2;
    now.scale = scale;
    now.x = x - shape.x * scale;
    now.y = y - shape.y * scale;
    shot.style.transform = `translate(${now.x}px, ${now.y}px) scale(${scale})`;
    // A big component passes over its own name on the way back. The name waits for it.
    const under = box(shot.querySelector(cut.whole ?? cut.on)!);
    const clear = name.offsetTop + 10 - (under.y + under.tall / 2);
    name.style.opacity = String(Math.min(1, Math.max(0, clear / 40)));
    point(cut, shot, local);

    film.style.setProperty("--anwyn-brand", t >= at("pages") ? GREEN : "#171717");
    end.toggleAttribute("data-on", t >= NAME);
    leaves.forEach((leaf, n) => {
      const wind = Math.sin(t * (0.9 + n * 0.3) + n) + Math.sin(t * 2.1 + n * 2) * 0.3;
      leaf.style.transform = `translate(${wind * (14 + n * 10) - t * 9}px, ${wind * (8 + n * 6)}px) rotate(${wind * 0.4}deg)`;
    });
  };

  /** Goes through the film up to a moment, as each shot begins where the one before it ended. */
  const reach = (t: number): void => {
    now.shot = -1;
    matched = { x: innerWidth / 2, y: REST, wide: 0, tall: 600 };
    for (const [n, { from }] of cuts.entries())
      if (from <= t) {
        show(from);
        show(Math.min(t, (cuts[n + 1]?.from ?? 99) - 0.001));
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
    hand,
    action: (from = 0) => (reach(from), (began = performance.now() - from * 1000)),
    showAt: (t: number) => ((began = null), reach(t)),
  });
  return () => cancelAnimationFrame(frame);
}
