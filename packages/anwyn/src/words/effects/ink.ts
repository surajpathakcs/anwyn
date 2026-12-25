// Ink on soft paper. It lands in the thick of each letter, runs out along the fibres, stands wet, and dries to its edge.
import { clamp, lerp, smoothstep } from "../../internal/math";
import { isPicture } from "../letters";
import { copyOf, svg, type Effect, type Scene } from "../scene";

let count = 0;

interface Wet {
  set: (values: { blur: number; rough: number; order: number; edge: number; steep: number; halo: number }) => void;
}

/** A filter that decides how far the ink has come: a blurred letter, uneven as paper is, cut off at an edge. */
function paper(scene: Scene, host: SVGElement, el: HTMLElement, picture: boolean): Wet {
  const { em, random } = scene;
  const id = `anwyn-words-ink-${String(++count)}`;
  const filter = svg(host, "filter", {
    id,
    x: "-15%",
    y: "-25%",
    width: "130%",
    height: "150%",
    "color-interpolation-filters": "sRGB",
  });
  const seed = Math.floor(random() * 900);
  const fine = (5.2 / em).toFixed(4);
  const wide = `${(0.75 / em).toFixed(4)} ${(0.5 / em).toFixed(4)}`;
  svg(filter, "feTurbulence", { type: "fractalNoise", baseFrequency: fine, numOctaves: 3, seed, result: "fibre" });
  svg(filter, "feTurbulence", {
    type: "fractalNoise",
    baseFrequency: wide,
    numOctaves: 2,
    seed: seed + 7,
    result: "blot",
  });
  // Neither blur ever changes, only how much of it there is: a new blur each frame is a new shader each frame.
  svg(filter, "feGaussianBlur", { in: "SourceAlpha", stdDeviation: 0.032 * em, result: "blurred" });
  const soft = svg(filter, "feComposite", {
    in: "blurred",
    in2: "SourceAlpha",
    operator: "arithmetic",
    k1: 0,
    k2: 0,
    k3: 1,
    k4: 0,
    result: "soft",
  });
  const bent = svg(filter, "feDisplacementMap", {
    in: "soft",
    in2: "fibre",
    scale: 0,
    xChannelSelector: "R",
    yChannelSelector: "G",
    result: "bent",
  });
  const mix = svg(filter, "feComposite", {
    in: "bent",
    in2: "blot",
    operator: "arithmetic",
    k1: 0,
    k2: 1,
    k3: 0,
    k4: 0,
  });
  const cut = svg(svg(filter, "feComponentTransfer", { result: "edge" }), "feFuncA", {
    type: "linear",
    slope: 1,
    intercept: 0,
  });
  if (picture) {
    // An emoji is wet in its own colours: they run a little way out, and it lies on them as it is.
    svg(filter, "feGaussianBlur", { in: "SourceGraphic", stdDeviation: 0.07 * em });
    svg(svg(filter, "feComponentTransfer", { result: "run" }), "feFuncA", { type: "linear", slope: 40 });
    svg(filter, "feComposite", { in: "SourceGraphic", in2: "run", operator: "over", result: "ink" });
  } else svg(filter, "feFlood", { "flood-color": "currentColor", result: "ink" });
  svg(filter, "feComposite", { in: "ink", in2: "edge", operator: "in", result: "word" });
  // The water goes further than the colour does.
  svg(filter, "feGaussianBlur", { in: "bent", stdDeviation: 0.07 * em, result: "water" });
  const pale = svg(svg(filter, "feComponentTransfer", { in: "water", result: "pale" }), "feFuncA", {
    type: "linear",
    slope: 0,
  });
  svg(filter, "feComposite", { in: "ink", in2: "pale", operator: "in", result: "halo" });
  const merge = svg(filter, "feMerge");
  svg(merge, "feMergeNode", { in: "halo" });
  svg(merge, "feMergeNode", { in: "word" });
  el.style.filter = `url(#${id})`;
  return {
    set({ blur, rough, order, edge, steep, halo }) {
      soft.setAttribute("k2", String(blur));
      soft.setAttribute("k3", String(1 - blur));
      bent.setAttribute("scale", String(rough * em));
      mix.setAttribute("k1", String(order));
      mix.setAttribute("k2", String(1 - order / 2));
      cut.setAttribute("slope", String(steep));
      cut.setAttribute("intercept", String(-edge * steep));
      pale.setAttribute("slope", String(halo));
    },
  };
}

const LEAVE = 0.6;
const LAND = 0.46;
const LENGTH = 2.2;

export const effect: Effect = (scene) => {
  const defs = svg(scene.layer, "svg", { width: 0, height: 0, "aria-hidden": "true", class: "anwyn-words-defs" });
  const old = copyOf(scene, "from");
  const word = copyOf(scene, "to");
  const leaving = paper(scene, defs, old, isPicture(scene.from.text));
  const coming = paper(scene, defs, word, isPicture(scene.to.text));
  let dry = false;
  return {
    length: LENGTH,
    draw(t) {
      // The old word sinks in: it thins to its thickest strokes, and pales.
      const gone = clamp(t / LEAVE);
      old.style.opacity = String(1 - smoothstep(0.25, 1, gone));
      if (gone < 1) {
        leaving.set({
          blur: 0.6 * gone,
          rough: 0.05 * gone,
          order: 1.1 * gone,
          edge: 0.42 * gone,
          steep: lerp(1, 2.6, gone),
          halo: 0.4 * gone * (1 - gone),
        });
      } else old.style.visibility = "hidden";

      const s = clamp((t - LAND) / (LENGTH - LAND));
      word.style.visibility = s > 0 ? "visible" : "hidden";
      if (s <= 0 || dry) return;
      dry = s >= 1;
      // Quick to run, slow to dry.
      const run = 1 - (1 - clamp(s / 0.5)) ** 2.6;
      const drying = smoothstep(0.34, 1, s);
      const wet = 1 - drying;
      word.style.opacity = String(smoothstep(0, 0.1, s));
      if (dry) word.style.filter = "none";
      else
        coming.set({
          blur: wet,
          rough: lerp(0.17, 0.1, run) * wet,
          order: 1.5 * wet,
          // From the core of the strokes, out past their edges, and back to the letter.
          edge: lerp(lerp(0.86, 0.2, run), 0, drying),
          steep: lerp(5, 1, drying),
          halo: 0.3 * run * wet,
        });
    },
  };
};
