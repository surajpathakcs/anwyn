// The film's one shot: where the camera is at every moment, which words are up, and when the colours change.
// Times are in seconds of the film. film.mjs presses the buttons at the same times.

interface Key {
  /** Arrives at this moment, and stays until `leave`. */
  at: number;
  leave: number;
  /** The card it looks at. */
  on: string;
  /** Pixels on the screen between the card's middle and the picture's. */
  dx?: number;
  dy?: number;
  scale: number;
  /** Tilt, turn and roll, in degrees. */
  turn: [number, number, number];
  /** Everything but this card steps back. */
  alone?: boolean;
}

// Two beats a second, and what matters lands on one: the sound is made to the same times (tools/films/sound.py).
const keys: Key[] = [
  { at: 0, leave: 0.95, on: "hero", scale: 4.5, turn: [2, -5, -1], dy: 80 },
  { at: 1.9, leave: 4.9, on: "hero", scale: 2.9, turn: [3, -7, 0], dy: 70 },
  { at: 6.1, leave: 7.1, on: "hero", scale: 0.44, turn: [30, -24, 9], dx: 150, dy: 165 },
  { at: 7.9, leave: 10.1, on: "chat", scale: 1.42, turn: [5, -13, 1.5], dx: 380, alone: true },
  { at: 10.8, leave: 12.3, on: "booking", scale: 1.5, turn: [6, 13, -1.5], dx: -330, alone: true },
  { at: 13, leave: 14.6, on: "chart", scale: 1.42, turn: [9, -12, 2], dx: 360, alone: true },
  { at: 15.5, leave: 17.1, on: "board", scale: 1.22, turn: [8, 12, -1.5], dx: -330, alone: true },
  { at: 18, leave: 21.5, on: "hero", scale: 0.98, turn: [17, 19, -5], dx: -60, dy: -170 },
  { at: 22.4, leave: 23.7, on: "theme-switch", scale: 2.3, turn: [4, -9, 0] },
  { at: 25.7, leave: 60, on: "hero", scale: 0.4, turn: [32, -20, 8] },
];

/** [from, to, where, the words]. A lighter second line follows after a "/". */
const words: [number, number, "over" | "left" | "right" | "low", string][] = [
  [1, 2.4, "over", "This save just failed."],
  [2.5, 4.4, "over", "A plain button wouldn't show you."],
  [5.6, 7.4, "low", "That was one button./There are 108 more components."],
  [7.8, 10.2, "left", "Answer/your customers"],
  [10.7, 12.4, "right", "Take/the booking"],
  [12.9, 14.7, "left", "Read/the numbers"],
  [15.4, 17.2, "right", "Plan/the week"],
];

/** When each line of code is there in full, and the colour it gives the wall. */
const colours: [number, string][] = [
  [18.5, "#c4502e"],
  [19.5, "#2f5fc4"],
  [20.5, "#2f6b4f"],
];
/** Light that falls on the wall for a moment: red as the save fails, green as it goes through. */
const flushes: [number, number, string][] = [
  [1, 2.5, "#d63a22"],
  [4.55, 5.3, "#2f8a5b"],
];
const LINE = "--anwyn-brand: ";
const END = 25;

const smooth = (t: number): number => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export function direct(setCode: (text: string) => void): () => void {
  const find = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
  const [world, wall, hero] = [find(".film-world"), find(".film-wall"), find("#film-hero")];
  const [box, code, end] = [find(".film-words"), find(".film-code"), find(".film-end")];
  const light = find(".film-light");
  const leaves = [...document.querySelectorAll<HTMLElement>(".film-leaves")];
  const middle = (element: HTMLElement): [number, number] => {
    let [x, y] = [element.offsetWidth / 2, element.offsetHeight / 2];
    for (let e: HTMLElement | null = element; e && e !== wall; e = e.offsetParent as HTMLElement | null)
      [x, y] = [x + e.offsetLeft, y + e.offsetTop];
    return [x, y];
  };

  const place = (): void => {
    const column = hero.parentElement!;
    column.style.top = "0px";
    column.style.top = `${wall.offsetHeight / 2 - middle(hero)[1]}px`;
    const [x, y] = middle(hero);
    wall.style.left = `${-x}px`;
    wall.style.top = `${-y}px`;
  };
  place();
  const watch = new ResizeObserver(place);
  watch.observe(wall);

  const lines = words.map(([from, to, where, text]) => {
    const line = document.createElement("p");
    line.dataset.where = where;
    let count = 0;
    line.innerHTML = text
      .split("/")
      .map(
        (part) =>
          `<span>${part
            .split(" ")
            .map((word) => `<b style="--n:${count++}">${word}</b>`)
            .join(" ")}</span>`,
      )
      .join("");
    box.append(line);
    return { from, to, line };
  });

  const cards = [...document.querySelectorAll<HTMLElement>(".film-card")];
  const spot = (key: Key): [number, number] => {
    const [x, y] = middle(document.getElementById(`film-${key.on}`)!);
    const [hx, hy] = middle(hero);
    return [x - hx - (key.dx ?? 0) / key.scale, y - hy - (key.dy ?? 0) / key.scale];
  };

  const show = (t: number): void => {
    let next = keys.findIndex((key) => t < key.at);
    if (next < 0) next = keys.length;
    const [a, b] = [keys[Math.max(0, next - 1)], keys[Math.min(next, keys.length - 1)]];
    const part = a === b || t <= a.leave ? 0 : smooth((t - a.leave) / (b.at - a.leave));
    const [[ax, ay], [bx, by]] = [spot(a), spot(b)];
    // It rises a little on the way, and never stands quite still.
    const far = Math.hypot(bx - ax, by - ay);
    const rise = 1 - Math.sin(part * Math.PI) * Math.min(0.42, far / 5200) * (a.alone && b.alone ? 1 : 0);
    const push = 1 + (t - a.at) * 0.008 * (1 - part);
    const scale = Math.exp(mix(Math.log(a.scale), Math.log(b.scale), part)) * rise * push;
    const [rx, ry, rz] = a.turn.map((turn, at) => mix(turn, b.turn[at], part));
    const [sx, sy] = [Math.sin(t * 0.55) * 0.9, Math.cos(t * 0.42) * 1.3];
    world.style.transform = `scale(${scale}) rotateX(${rx + sx}deg) rotateY(${ry + sy}deg) rotateZ(${rz}deg) translate(${-mix(ax, bx, part)}px, ${-mix(ay, by, part)}px)`;
    const alone = part < 0.1 ? a : part > 0.7 ? b : null;
    const name = alone?.alone ? `film-${alone.on}` : null;
    for (const card of cards) card.toggleAttribute("data-back", name !== null && card.id !== name);
    hero.toggleAttribute("data-back", name !== null);
    leaves.forEach((leaf, at) => {
      const wind = Math.sin(t * (0.7 + at * 0.25) + at) + Math.sin(t * 1.7 + at * 2) * 0.35;
      leaf.style.transform = `translate(${wind * (10 + at * 7)}px, ${wind * (6 + at * 4)}px) rotate(${wind * 0.35}deg)`;
    });

    for (const { from, to, line } of lines) {
      line.toggleAttribute("data-on", t >= from && t < to);
      line.toggleAttribute("data-gone", t >= to);
    }

    code.toggleAttribute("data-on", t > 17.5 && t < 21.6);
    let text = "";
    colours.forEach(([full, colour], at) => {
      const from = at ? colours[at - 1][0] + 0.4 : 17.7;
      if (t < from) return;
      const typed = Math.min(1, (t - from) / (full - from - 0.12));
      text = at
        ? LINE + colour.slice(0, Math.round(typed * colour.length))
        : (LINE + colour).slice(0, Math.round(typed * (LINE + colour).length));
      if (typed === 1) text += ";";
    });
    setCode(text);
    const [hx, hy] = middle(hero);
    for (const card of [...cards, hero]) {
      const [x, y] = middle(card);
      const away = Math.hypot(x - hx, y - hy) / 5200;
      const own = colours.findLast(([full]) => t > full + away);
      if (own && card.dataset.brand !== own[1]) {
        card.dataset.brand = own[1];
        card.style.setProperty("--anwyn-brand", own[1]);
      }
    }
    const flush = flushes.find(([from, to]) => t >= from && t < to);
    const lit = flush?.[2] ?? colours.findLast(([full]) => t > full)?.[1];
    if (lit) light.style.setProperty("--anwyn-brand", lit);
    light.toggleAttribute("data-on", lit !== undefined && t < 21.7);
    light.toggleAttribute("data-flush", flush !== undefined);
    end.toggleAttribute("data-on", t > END);
    find(".film").toggleAttribute("data-end", t > END - 0.4);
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
    filmTime: () => (began === null ? -1 : (performance.now() - began) / 1000),
  });
  return () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    box.replaceChildren();
  };
}
