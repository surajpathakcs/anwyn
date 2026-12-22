// The letter's paper in the DOM: finding the parts the fold writes to, writing them and clearing them.
import { brightness, cast, darkness, lum, type Fold } from "./fold";

/** The elements whose style the fold writes while it moves. */
export interface Parts {
  topShade: (HTMLElement | undefined)[];
  topGlint: (HTMLElement | undefined)[];
  bottomShade: (HTMLElement | undefined)[];
  bottomGlint: (HTMLElement | undefined)[];
  castTop: HTMLElement | null;
  castBottom: HTMLElement | null;
}

const round = (x: number): number => Math.round(x * 1000) / 1000;
const all = (root: HTMLElement, selector: string): (HTMLElement | undefined)[] =>
  Array.from(root.querySelectorAll<HTMLElement>(selector));

export function collect(root: HTMLElement): Parts {
  return {
    topShade: all(root, ".anwyn-letter-top .anwyn-letter-shade"),
    topGlint: all(root, ".anwyn-letter-top .anwyn-letter-glint"),
    bottomShade: all(root, ".anwyn-letter-bottom .anwyn-letter-shade"),
    bottomGlint: all(root, ".anwyn-letter-bottom .anwyn-letter-glint"),
    castTop: root.querySelector<HTMLElement>(".anwyn-letter-cast-top"),
    castBottom: root.querySelector<HTMLElement>(".anwyn-letter-cast-bottom"),
  };
}

/**
 * Writes the fold to the page: thirteen style writes. Exception to CONVENTIONS 11.5: CSS needs strings,
 * so the template strings are allocated here; nothing else is, and this runs only while a fold moves.
 * Element order in each list is [face, back].
 */
export function paint(root: HTMLElement, parts: Parts, f: Fold): void {
  root.style.setProperty("--anwyn-letter-top", `${round(f.top)}deg`);
  root.style.setProperty("--anwyn-letter-bottom", `${round(f.bottom)}deg`);
  root.style.setProperty("--anwyn-letter-crack", `${round(f.crack)}`);
  for (let side = 0; side < 2; side++) {
    const back = side === 1;
    const tl = lum(f.top, 1, back);
    const bl = lum(f.bottom, -1, back);
    const ts = parts.topShade[side];
    const tg = parts.topGlint[side];
    const bs = parts.bottomShade[side];
    const bg = parts.bottomGlint[side];
    if (ts) ts.style.opacity = `${round(0.45 * darkness(tl))}`;
    if (tg) tg.style.opacity = `${round(0.35 * brightness(tl))}`;
    if (bs) bs.style.opacity = `${round(0.45 * darkness(bl))}`;
    if (bg) bg.style.opacity = `${round(0.35 * brightness(bl))}`;
  }
  if (parts.castTop) parts.castTop.style.opacity = `${round(0.28 * cast(f.top))}`;
  if (parts.castBottom) parts.castBottom.style.opacity = `${round(0.28 * cast(f.bottom))}`;
}

/** Removes everything `paint` wrote, so the stylesheet's state rules take over. */
export function unpaint(root: HTMLElement, parts: Parts): void {
  root.style.removeProperty("--anwyn-letter-top");
  root.style.removeProperty("--anwyn-letter-bottom");
  root.style.removeProperty("--anwyn-letter-crack");
  for (const list of [parts.topShade, parts.topGlint, parts.bottomShade, parts.bottomGlint]) {
    for (const el of list) if (el) el.style.opacity = "";
  }
  if (parts.castTop) parts.castTop.style.opacity = "";
  if (parts.castBottom) parts.castBottom.style.opacity = "";
}
