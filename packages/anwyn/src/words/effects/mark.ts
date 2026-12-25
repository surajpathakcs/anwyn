// A felt tip in a hand: the word is written anew, and then marked.
import { clamp, easeInOutSine, smoothstep } from "../../internal/math";
import { copyOf, svg, type Effect } from "../scene";
import { middle, outline, strokesOf } from "./stroke";

let count = 0;

export const effect: Effect = (scene) => {
  const { layer, from, to, em, base, mark, rtl, random } = scene;
  // The mark of the word before is still lying there.
  const before = [...layer.children] as HTMLElement[];
  const same = from.text === to.text;
  const old = same ? null : copyOf(scene, "from");
  const word = same ? null : copyOf(scene, "to");
  const wait = same ? 0.05 : 0.62;

  const strokes = strokesOf(mark, { w: to.width, h: to.height, base, em }, random);
  const total = strokes.reduce((sum, s) => sum + s.length, 0);
  // A longer line is drawn faster, but it does take longer.
  const drawing = mark === "over" ? 0.42 + total / (em * 34) : 0.34 + total / (em * 30);
  const id = `anwyn-words-mark-${String(++count)}`;
  const host = svg(layer, "svg", {
    class: "anwyn-words-mark",
    "data-anwyn-mark": mark,
    viewBox: `0 0 ${String(to.width)} ${String(to.height)}`,
    preserveAspectRatio: "none",
    "aria-hidden": "true",
  });
  if (rtl) host.style.transform = "scaleX(-1)";
  const filter = svg(host, "filter", {
    id: `${id}-f`,
    x: "-10%",
    y: "-30%",
    width: "120%",
    height: "160%",
    "color-interpolation-filters": "sRGB",
  });
  // Paper under a felt tip: a rough edge, and streaks where the tip runs dry.
  const seed = Math.floor(random() * 900);
  svg(filter, "feTurbulence", { type: "fractalNoise", baseFrequency: 6 / em, numOctaves: 2, seed, result: "grain" });
  svg(filter, "feDisplacementMap", {
    in: "SourceGraphic",
    in2: "grain",
    scale: em * (mark === "over" ? 0.014 : 0.03),
    xChannelSelector: "R",
    yChannelSelector: "G",
    result: "rough",
  });
  svg(filter, "feTurbulence", {
    type: "fractalNoise",
    baseFrequency: mark === "over" ? `${(0.12 / em).toFixed(4)} ${(9 / em).toFixed(4)}` : 9 / em,
    numOctaves: 2,
    seed: seed + 3,
  });
  // The noise has colours; only how strong it is matters here.
  const [slope, least] = mark === "over" ? [1.5, 0.12] : [3.2, -0.6];
  svg(filter, "feColorMatrix", {
    values: `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${String(slope)} 0 0 0 ${String(least)}`,
    result: "streaks",
  });
  svg(filter, "feComposite", { in: "rough", in2: "streaks", operator: "arithmetic", k1: 0.42, k2: 0.6 });

  const group = svg(host, "g", { filter: `url(#${id}-f)` });
  const masks = strokes.map((stroke, i) => {
    const far = Math.max(...stroke.dots.map((d) => d.r)) * 2 + em * 0.12;
    const mask = svg(host, "mask", {
      id: `${id}-${String(i)}`,
      maskUnits: "userSpaceOnUse",
      x: -to.width - em * 3,
      y: -to.height * 2,
      width: to.width * 3 + em * 6,
      height: to.height * 5,
    });
    const line = svg(mask, "path", {
      d: middle(stroke),
      fill: "none",
      stroke: "#fff",
      "stroke-width": far,
      "stroke-linecap": mark === "over" ? "butt" : "round",
      "stroke-linejoin": "round",
    });
    const long = stroke.length + far;
    line.setAttribute("stroke-dasharray", `${String(long)} ${String(long * 2)}`);
    svg(group, "path", {
      d: outline(stroke, mark === "over"),
      mask: `url(#${id}-${String(i)})`,
      class: "anwyn-words-ink",
    });
    return { line, long, length: stroke.length };
  });

  return {
    length: wait + drawing,
    keep: true,
    bare: same,
    draw(t) {
      if (old && word) {
        const gone = smoothstep(0, 0.3, t);
        old.style.opacity = String(1 - gone);
        word.style.opacity = String(smoothstep(0.24, 0.56, t));
        for (const el of before) el.style.opacity = String(1 - gone);
      }
      let left = easeInOutSine(clamp((t - wait) / drawing)) * total;
      for (const { line, long, length } of masks) {
        const part = clamp(left / length);
        left -= length;
        line.setAttribute("stroke-dashoffset", String(long * (1 - part)));
        line.style.visibility = part > 0 ? "visible" : "hidden";
      }
      if (t >= wait + drawing) for (const el of [...before, old, word]) el?.remove();
    },
  };
};
