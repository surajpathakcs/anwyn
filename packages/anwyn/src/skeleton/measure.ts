// Finds the words and pictures inside an element, and where they are.
import { clipBar, intersect, textBars, type Bar, type Box, type Words } from "./bars";

/** Shown as one block each, whatever is inside them. The stylesheet hides the same list. */
const MEDIA = "img, video, svg, canvas, button, input, select, textarea";

interface Found {
  words: Text[];
  media: Element[];
}

const isWords = (node: Node): node is Text => node.nodeType === Node.TEXT_NODE && /\S/.test(node.nodeValue ?? "");

function find(el: Element, found: Found = { words: [], media: [] }): Found {
  for (const node of el.childNodes) {
    if (isWords(node)) found.words.push(node);
    else if (node instanceof Element) {
      if (node.matches(MEDIA)) found.media.push(node);
      else find(node, found);
    }
  }
  return found;
}

function cornersOf(style: CSSStyleDeclaration, { w, h }: Box): Bar["corners"] {
  const short = Math.min(w, h);
  const read = (radius: string): number => {
    const n = parseFloat(radius) || 0;
    return Math.min(radius.split(" ")[0].endsWith("%") ? (n / 100) * short : n, short / 2);
  };
  return [
    read(style.borderTopLeftRadius),
    read(style.borderTopRightRadius),
    read(style.borderBottomRightRadius),
    read(style.borderBottomLeftRadius),
  ];
}

const clips = (style: CSSStyleDeclaration): boolean => style.overflowX !== "" && style.overflowX !== "visible";

/** A bar for each line of text and each picture or control in `content`, placed from the corner of `origin`. */
export function measure(content: HTMLElement, origin: HTMLElement): Bar[] {
  const from = origin.getBoundingClientRect();
  // Rects are as seen on screen; bars are drawn inside whatever scaling the page applies.
  const scale = from.width / origin.offsetWidth || 1;
  const place = (rect: DOMRect): Box => ({
    x: (rect.left - from.left) / scale,
    y: (rect.top - from.top) / scale,
    w: rect.width / scale,
    h: rect.height / scale,
  });

  const known = new Map<Element, Bar[]>();
  /** Everything that clips the children of `el`, nearest first. */
  const framesOf = (el: Element | null): Bar[] => {
    if (!el || !content.contains(el)) return [];
    let frames = known.get(el);
    if (!frames) {
      const style = getComputedStyle(el);
      const outer = framesOf(el.parentElement);
      const box = place(el.getBoundingClientRect());
      frames = clips(style) ? [{ ...box, corners: cornersOf(style, box) }, ...outer] : outer;
      known.set(el, frames);
    }
    return frames;
  };

  const blocks: Element[] = [];
  const blockOf = (el: Element): number => {
    let block = el;
    while (block !== content && block.parentElement && getComputedStyle(block).display === "inline")
      block = block.parentElement;
    const at = blocks.indexOf(block);
    return at < 0 ? blocks.push(block) - 1 : at;
  };

  const { words, media } = find(content);
  const runs: Words[] = [];
  const range = document.createRange();
  for (const text of words) {
    const el = text.parentElement;
    if (!el) continue;
    const style = getComputedStyle(el);
    if (style.visibility === "hidden") continue;
    const size = parseFloat(style.fontSize);
    const block = blockOf(el);
    const frames = framesOf(el);
    range.selectNodeContents(text);
    for (const rect of range.getClientRects()) {
      const seen = frames.reduce<Box | null>((box, frame) => box && intersect(box, frame), place(rect));
      // Less than two pixels is a space, or words meant only for screen readers.
      if (seen && seen.w >= 2 && seen.h >= 2) runs.push({ ...seen, size, block });
    }
  }

  const bars = textBars(runs);
  for (const el of media) {
    const style = getComputedStyle(el);
    if (style.visibility === "hidden") continue;
    const box = place(el.getBoundingClientRect());
    const bar = framesOf(el.parentElement).reduce<Bar | null>((seen, frame) => seen && clipBar(seen, frame), {
      ...box,
      corners: cornersOf(style, box),
    });
    if (bar && bar.w >= 2 && bar.h >= 2) bars.push(bar);
  }
  return bars;
}

/** What can arrive on its own: outermost elements that hold words, and pictures and controls. */
export interface Unit {
  el: HTMLElement | SVGElement;
  /** It has a surface that was there all along, so only its words may fade in. */
  surface: boolean;
}

function hasSurface(el: Element): boolean {
  const { backgroundColor, backgroundImage, borderTopWidth, boxShadow } = getComputedStyle(el);
  const clear = backgroundColor === "transparent" || /^rgba\(.*, 0\)$|\/ 0\)$/.test(backgroundColor);
  return !clear || backgroundImage !== "none" || parseFloat(borderTopWidth) > 0 || boxShadow !== "none";
}

export function unitsOf(el: HTMLElement | SVGElement, units: Unit[] = []): Unit[] {
  if (el.matches(MEDIA)) {
    units.push({ el, surface: false });
    return units;
  }
  if ([...el.childNodes].some(isWords)) {
    const surface = hasSurface(el);
    units.push({ el, surface });
    if (!surface) return units;
  }
  for (const child of el.children)
    if (child instanceof HTMLElement || child instanceof SVGElement) unitsOf(child, units);
  return units;
}
