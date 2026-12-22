# Letter

Entry `anwyn/letter` · component `Letter` · stylesheet `anwyn/letter.css` · class prefix `anwyn-letter` · variables `--anwyn-letter-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first. You own `packages/anwyn/src/letter/**`, `packages/anwyn/test/browser/letter.browser.test.ts` and `apps/docs/app/letter/**`. Touch nothing else.

## 1. Feel

A real letter lying on the page: one sheet of good paper folded in three, the top third folded down over the outside and held with a blob of wax. As you scroll to it, the wax cracks along the paper's edge, the top flap lifts toward you and falls open, then the bottom third unfolds and settles flat with a small breath. The paper catches the light as it turns, the flaps cast soft shadows on the middle, and once open the two creases stay, as they do. Scroll back past it and it folds itself up again, the broken seal now showing its crack. No envelope animation clichés, no glow, no confetti: paper, light and wax.

## 2. Public API

```ts
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface LetterProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What's written in the letter. Any content; it sets the letter's height. Always read in full by screen readers. */
  children: ReactNode;
  /** Up to two characters pressed into the wax (initials). "" leaves the wax plain; false leaves the letter unsealed. Default "". */
  seal?: string | false;
  /** Whether the letter is open. Give it to control the letter yourself (with `onOpenChange`). */
  open?: boolean;
  /** Whether it starts open when you don't control it. Default false. */
  defaultOpen?: boolean;
  /** Called when the letter wants to open or fold: when it scrolls into place, scrolls back away, or focus moves into it. */
  onOpenChange?: (open: boolean) => void;
  /** Whether it folds itself up again when you scroll back up past it. Default true. */
  refold?: boolean;
  /** Which palette the paper and wax use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** Your words in a letter folded in three and sealed with wax. It opens as it scrolls into view. */
export function Letter(props: LetterProps): React.ReactElement;
```

- `seal`: the first two user-perceived characters (`Array.from(seal).slice(0, 2).join("")`).
- Controlled when `open !== undefined`. In controlled mode every trigger only calls `onOpenChange(next)`; the letter moves when `open` changes. Uncontrolled: triggers change internal state and call `onOpenChange` too.
- How tall it gets: as tall as its content plus padding (minimum `--anwyn-letter-min-height`). The fold divides whatever height the content takes into thirds (see §6), so any length works. If one third ends up taller than 1.5 × the letter's width, `warnOnce("letter-tall", "Letter: the content is very tall for a letter, so the folded packet will be taller than it is wide. Consider a shorter letter or a wider one.")`.

## 3. DOM

```html
<div class="anwyn-letter {className}" data-anwyn-theme="auto" data-anwyn-state="folded" style="{style}" {...rest} ref>
  <div class="anwyn-letter-stage">
    <div class="anwyn-letter-mid" aria-hidden="true">
      <span class="anwyn-letter-cast anwyn-letter-cast-top"></span>
      <span class="anwyn-letter-cast anwyn-letter-cast-bottom"></span>
    </div>
    <div class="anwyn-letter-sheet" tabindex="-1">{children}</div>
    <div class="anwyn-letter-flap anwyn-letter-bottom" aria-hidden="true" inert>
      <div class="anwyn-letter-face">
        <div class="anwyn-letter-copy">{children}</div>
        <span class="anwyn-letter-shade"></span><span class="anwyn-letter-glint"></span>
      </div>
      <div class="anwyn-letter-back">
        <span class="anwyn-letter-wax anwyn-letter-wax-lower"><span class="anwyn-letter-mark">S</span></span>
        <span class="anwyn-letter-shade"></span><span class="anwyn-letter-glint"></span>
      </div>
    </div>
    <div class="anwyn-letter-flap anwyn-letter-top" aria-hidden="true" inert>
      <div class="anwyn-letter-face">
        <div class="anwyn-letter-copy">{children}</div>
        <span class="anwyn-letter-shade"></span><span class="anwyn-letter-glint"></span>
      </div>
      <div class="anwyn-letter-back">
        <span class="anwyn-letter-wax anwyn-letter-wax-upper"><span class="anwyn-letter-mark">S</span></span>
        <span class="anwyn-letter-shade"></span><span class="anwyn-letter-glint"></span>
      </div>
    </div>
  </div>
</div>
```

- **The real content** is `.anwyn-letter-sheet`, in normal flow: it alone sets the height, stays in the accessibility tree at all times, and is the only live copy (links work, text selects) once the letter is open. While the letter is not fully open it is clipped to the middle third (where the folded packet sits); the flaps cover it.
- **The flaps** show two inert, `aria-hidden` copies of the children, each positioned so its panel shows the right third of the page. They are a picture of the content. Document: "While folded, your content is also drawn twice as an inert picture inside the flaps. Avoid `id`s, autoplaying media and effects with side effects inside a letter."
- DOM order is mid, sheet, bottom flap, top flap: the stage does **not** preserve 3D, so the flaps paint in DOM order and the top flap always lies over the bottom one, with no depth-sorting glitches (each flap preserves 3D only for its own two faces).
- `seal === false`: no `.anwyn-letter-wax` elements. Wax `.anwyn-letter-mark` is omitted when the seal text is "".
- `data-anwyn-state`: `folded`, `opening`, `open`, `folding`, `still` (reduced motion: shown open). Also `data-anwyn-cracked` once the seal has been broken (it stays).

## 4. Stylesheet (`letter.css`, complete)

```css
/*
 * Anwyn · Letter. A letter folded in three and sealed with wax.
 * Geometry is all percentages of the sheet: the top third is 0.88 of the others so the seal can sit on its edge.
 * JS writes only the two flap angles, the light on each face and the cast shadows, while they move.
 */
@import "../internal/theme.css";

:where(.anwyn-letter) {
  --anwyn-letter-width: 28rem;
  --anwyn-letter-min-height: 16rem;
  --anwyn-letter-pad: clamp(1.25rem, 7cqi, 2.25rem);
  --anwyn-letter-paper: #f7f3ea;
  --anwyn-letter-back: #ece6d8;
  --anwyn-letter-ink: #2c2a26;
  --anwyn-letter-font: inherit;
  --anwyn-letter-wax: #8e2b22;
  --anwyn-letter-shade: rgb(38 30 22);
  --anwyn-letter-light: rgb(255 252 244);
  --anwyn-letter-crease: rgb(38 30 22 / 0.09);
  --anwyn-letter-drop: 0 1px 1px rgb(38 30 22 / 0.08), 0 10px 26px -12px rgb(38 30 22 / 0.32);
  --anwyn-letter-perspective: 1800px;
  --anwyn-letter-grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .08 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  @variant anwyn-dark {
    --anwyn-letter-paper: #dcd5c7;
    --anwyn-letter-back: #cfc8b9;
    --anwyn-letter-wax: #7a241d;
    --anwyn-letter-drop: 0 1px 1px rgb(0 0 0 / 0.3), 0 12px 30px -12px rgb(0 0 0 / 0.7);
  }
}

.anwyn-letter {
  /* Set by JS while moving; these are the resting (open) values. */
  --anwyn-letter-top: 0deg;
  --anwyn-letter-bottom: 0deg;
  --anwyn-letter-crack: 0;
  position: relative;
  display: block;
  width: var(--anwyn-letter-width);
  max-width: 100%;
  container-type: inline-size;
  color: var(--anwyn-letter-ink);
  font-family: var(--anwyn-letter-font);
}

.anwyn-letter-stage {
  position: relative;
  perspective: var(--anwyn-letter-perspective);
  perspective-origin: 50% 40%;
}

/* The real content: in flow, sets the height. */
.anwyn-letter-sheet,
.anwyn-letter-copy {
  box-sizing: border-box;
  min-height: var(--anwyn-letter-min-height);
  padding: var(--anwyn-letter-pad);
}
.anwyn-letter-sheet {
  position: relative;
  outline: none;
}

/* Paper, shared by the middle and every flap face. */
.anwyn-letter-mid,
.anwyn-letter-face,
.anwyn-letter-back {
  background-color: var(--anwyn-letter-paper);
  background-image:
    var(--anwyn-letter-grain),
    radial-gradient(140% 100% at 50% 0%, color-mix(in oklab, var(--anwyn-letter-light) 45%, transparent), transparent 62%);
  box-shadow: var(--anwyn-letter-drop);
}
.anwyn-letter-back {
  background-color: var(--anwyn-letter-back);
}

.anwyn-letter-mid {
  position: absolute;
  inset: 30.5556% 0 34.7222%;
}

.anwyn-letter-flap {
  position: absolute;
  left: 0;
  right: 0;
  transform-style: preserve-3d;
}
.anwyn-letter-top {
  top: 0;
  height: 30.5556%;
  transform-origin: 50% 100%;
  transform: rotateX(calc(-1 * var(--anwyn-letter-top)));
}
.anwyn-letter-bottom {
  top: 65.2778%;
  height: 34.7222%;
  transform-origin: 50% 0%;
  transform: rotateX(var(--anwyn-letter-bottom));
}

.anwyn-letter-face,
.anwyn-letter-back {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.anwyn-letter-face {
  overflow: hidden;
}
.anwyn-letter-back {
  transform: rotateX(180deg);
  /* The wax hangs past the top flap's edge. */
  overflow: visible;
}

/* Each flap shows its third of a full-height copy of the page. */
.anwyn-letter-copy {
  position: absolute;
  left: 0;
  right: 0;
  user-select: none;
}
.anwyn-letter-top .anwyn-letter-copy {
  top: 0;
  height: 327.2727%; /* 100 / 30.5556 */
}
.anwyn-letter-bottom .anwyn-letter-copy {
  top: -188%; /* −65.2778 / 34.7222 */
  height: 288%; /* 100 / 34.7222 */
}

/* Light on each face, driven by JS while a flap turns. */
.anwyn-letter-shade,
.anwyn-letter-glint {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
}
.anwyn-letter-shade {
  background: var(--anwyn-letter-shade);
}
.anwyn-letter-glint {
  background: var(--anwyn-letter-light);
}

/* Shadows the flaps cast on the middle while they stand up. */
.anwyn-letter-cast {
  position: absolute;
  left: 0;
  right: 0;
  height: 45%;
  opacity: 0;
  pointer-events: none;
}
.anwyn-letter-cast-top {
  top: 0;
  background: linear-gradient(to bottom, var(--anwyn-letter-shade), transparent);
}
.anwyn-letter-cast-bottom {
  bottom: 0;
  background: linear-gradient(to top, var(--anwyn-letter-shade), transparent);
}

/* Not fully open: the live content shows only in the middle third, under the flaps. */
.anwyn-letter:is([data-anwyn-state="folded"], [data-anwyn-state="opening"], [data-anwyn-state="folding"]) .anwyn-letter-sheet {
  clip-path: inset(30.5556% 0 34.7222%);
}

/* Fully open: the flaps step aside and the live sheet is the letter. */
.anwyn-letter:is([data-anwyn-state="open"], [data-anwyn-state="still"]) :is(.anwyn-letter-flap, .anwyn-letter-mid) {
  visibility: hidden;
}
/* The open sheet is paper itself, with the two creases it keeps (setting background-image replaces the list, so the paper layers repeat). */
.anwyn-letter:is([data-anwyn-state="open"], [data-anwyn-state="still"]) .anwyn-letter-sheet {
  background-color: var(--anwyn-letter-paper);
  box-shadow: var(--anwyn-letter-drop);
  background-image:
    linear-gradient(to bottom, transparent calc(30.5556% - 1px), var(--anwyn-letter-crease) calc(30.5556% - 1px), var(--anwyn-letter-crease) 30.5556%, color-mix(in oklab, var(--anwyn-letter-light) 60%, transparent) 30.5556%, transparent calc(30.5556% + 1px)),
    linear-gradient(to bottom, transparent calc(65.2778% - 1px), var(--anwyn-letter-crease) calc(65.2778% - 1px), var(--anwyn-letter-crease) 65.2778%, color-mix(in oklab, var(--anwyn-letter-light) 60%, transparent) 65.2778%, transparent calc(65.2778% + 1px)),
    var(--anwyn-letter-grain),
    radial-gradient(140% 100% at 50% 0%, color-mix(in oklab, var(--anwyn-letter-light) 45%, transparent), transparent 62%);
}

/* Folded: the packet is the flaps (180°). These are the server-rendered angles. */
.anwyn-letter[data-anwyn-state="folded"] {
  --anwyn-letter-top: 180deg;
  --anwyn-letter-bottom: 180deg;
}
.anwyn-letter[data-anwyn-cracked] {
  --anwyn-letter-crack: 1;
}

/* The wax: one blob, drawn twice and broken along the top flap's edge. */
.anwyn-letter-wax {
  position: absolute;
  left: 50%;
  width: clamp(40px, 14cqi, 60px);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 49% 51% 47% 53% / 52% 47% 53% 48%;
  background: radial-gradient(circle at 36% 30%,
    color-mix(in oklab, var(--anwyn-letter-wax) 62%, var(--anwyn-letter-light)) 0,
    var(--anwyn-letter-wax) 42%,
    color-mix(in oklab, var(--anwyn-letter-wax) 72%, var(--anwyn-letter-shade)) 100%);
  box-shadow:
    inset 0 0 0 clamp(4px, 1.4cqi, 6px) color-mix(in oklab, var(--anwyn-letter-wax) 88%, var(--anwyn-letter-shade)),
    inset 0 1px 1px color-mix(in oklab, var(--anwyn-letter-light) 40%, transparent);
  filter: drop-shadow(0 1px 1.2px rgb(38 30 22 / 0.35));
}
/* On the top flap's back: centred on its free edge (the back's bottom edge). */
.anwyn-letter-wax-upper {
  bottom: 0;
  transform: translate(-50%, 50%) translateY(calc(-1px * var(--anwyn-letter-crack))) rotate(calc(-2deg * var(--anwyn-letter-crack)));
  clip-path: polygon(0 0, 100% 0, 100% 50%, 92% 54%, 84% 47%, 75% 55%, 66% 48%, 58% 53%, 50% 46%, 41% 54%, 33% 47%, 25% 55%, 16% 48%, 8% 53%, 0 49%);
}
/* On the bottom flap's back: at 88% of its height, which is the top flap's edge when folded.
   Its crack line sits 1.5% higher so the two halves overlap and show no seam while whole. */
.anwyn-letter-wax-lower {
  top: 88%;
  transform: translate(-50%, -50%) translateY(calc(0.6px * var(--anwyn-letter-crack)));
  clip-path: polygon(0 47.5%, 8% 51.5%, 16% 46.5%, 25% 53.5%, 33% 45.5%, 41% 52.5%, 50% 44.5%, 58% 51.5%, 66% 46.5%, 75% 53.5%, 84% 45.5%, 92% 52.5%, 100% 48.5%, 100% 100%, 0 100%);
}
.anwyn-letter-mark {
  font: italic 600 clamp(16px, 5.6cqi, 24px) / 1 Georgia, "Times New Roman", serif;
  color: color-mix(in oklab, var(--anwyn-letter-wax) 70%, var(--anwyn-letter-shade));
  text-shadow: 0 1px 0 color-mix(in oklab, var(--anwyn-letter-wax) 55%, var(--anwyn-letter-light));
  user-select: none;
}

@media (scripting: none) {
  .anwyn-letter .anwyn-letter-sheet {
    clip-path: none;
    background-color: var(--anwyn-letter-paper);
    box-shadow: var(--anwyn-letter-drop);
  }
  .anwyn-letter :is(.anwyn-letter-flap, .anwyn-letter-mid) {
    visibility: hidden;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anwyn-letter .anwyn-letter-sheet {
    clip-path: none;
    background-color: var(--anwyn-letter-paper);
    box-shadow: var(--anwyn-letter-drop);
  }
  .anwyn-letter :is(.anwyn-letter-flap, .anwyn-letter-mid) {
    visibility: hidden;
  }
}
```

Notes on the CSS:
- The wax `drop-shadow` uses a fixed shading colour at low alpha; it is shading, not a theme colour. Everything else comes from variables.
- `--anwyn-letter-top` and `--anwyn-letter-bottom` are degrees **folded** (180 = folded, 0 = flat open). The server HTML of a folded letter is already the packet (state `folded` sets both to 180deg), so there is no flash.
- The fold geometry: with H the sheet height and P a lower third, H = 0.88P + P + P, so P = H / 2.88. Top third 30.5556%, middle and bottom 34.7222% each. Folded, the packet is the middle third; the top flap's back covers its upper 88% and a strip of the bottom flap's back shows below its edge; the seal sits on that edge.

Variables (docs table):

| Variable | Light | Dark | Sets |
|---|---|---|---|
| `--anwyn-letter-width` | `28rem` | same | the letter's width (never wider than its container) |
| `--anwyn-letter-min-height` | `16rem` | same | shortest sheet |
| `--anwyn-letter-pad` | `clamp(1.25rem, 7cqi, 2.25rem)` | same | margins of the page |
| `--anwyn-letter-paper` | `#f7f3ea` | `#dcd5c7` | the writing side |
| `--anwyn-letter-back` | `#ece6d8` | `#cfc8b9` | the outside of the folded packet |
| `--anwyn-letter-ink` | `#2c2a26` | same | text colour inside |
| `--anwyn-letter-font` | `inherit` | same | font inside |
| `--anwyn-letter-wax` | `#8e2b22` | `#7a241d` | sealing wax |
| `--anwyn-letter-shade` | `rgb(38 30 22)` | same | shade on faces turned from the light, cast shadows |
| `--anwyn-letter-light` | `rgb(255 252 244)` | same | light on faces turned toward it |
| `--anwyn-letter-crease` | `rgb(38 30 22 / 0.09)` | same | the two fold lines |
| `--anwyn-letter-drop` | see CSS | see CSS | the paper's shadow on the page |
| `--anwyn-letter-perspective` | `1800px` | same | depth of the folding |
| `--anwyn-letter-grain` | paper noise (SVG) | same | paper texture; `none` for flat paper |

Paper stays light in the dark scheme on purpose: it's a physical sheet. The dark defaults dim it so it doesn't glare. Ink on paper meets 4.5:1 in both (#2c2a26 on #dcd5c7 is about 10:1).

## 5. Files

```
src/letter/index.tsx           component, triggers, loop
src/letter/fold.ts             fold choreography, light, trigger decision (pure)
src/letter/letter.css
src/letter/fold.node.test.ts
src/letter/letter.ssr.test.tsx
src/letter/letter.dom.test.tsx
```

## 6. Fold choreography and light (`fold.ts`)

The order follows a real letter folded in three. The bottom third is folded up first; the top third is folded down over it, so the top flap is the outermost layer and carries the seal on its edge. So: **opening** cracks the seal, lifts the **top** flap first, then unfolds the bottom; **folding** closes the **bottom** flap first, then brings the top down over it. (The lab sketch opened the bottom first. Don't copy that.)

```ts
import { DEG, clamp, easeInOutCubic, easeOutBack, easeOutCubic } from "../internal/math";

export const TOP_SHARE = 0.88 / 2.88; // 0.305556
export const PANEL_SHARE = 1 / 2.88; // 0.347222
/** Where the folded packet's centre sits, as a fraction of the sheet's height. */
export const PACKET_CENTRE = TOP_SHARE + PANEL_SHARE / 2; // 0.479167

/** Degrees folded for each flap (180 folded, 0 flat) and how broken the seal is (0 whole, 1 cracked). */
export interface Fold {
  top: number;
  bottom: number;
  crack: number;
}

/**
 * Opening, `t` ms after it began, from the fold `from` (180/180/0 when sealed; anything when reversing).
 * Writes into `out`; returns true while still moving.
 *   crack 0–260ms → top flap from 180ms over 920ms, easing out → bottom flap from 78% of the top's
 *   run over 1000ms, easing out with a small settle past flat.
 * Durations shrink in proportion to how far each flap still has to go.
 */
export function opening(t: number, from: Fold, out: Fold): boolean {
  out.crack = Math.max(from.crack, clamp(t / 260));
  const delayT = from.crack < 1 ? 180 : 0;
  const durT = 920 * (from.top / 180);
  const kT = durT > 0 ? easeOutCubic(clamp((t - delayT) / durT)) : 1;
  out.top = from.top * (1 - kT);
  const delayB = delayT + 0.78 * durT;
  const durB = 1000 * (Math.max(0, from.bottom) / 180);
  const kB = durB > 0 ? easeOutBack(clamp((t - delayB) / durB), 0.5) : 1;
  out.bottom = from.bottom * (1 - kB);
  return t < Math.max(delayT + durT, delayB + durB, 260);
}

/**
 * Folding, `t` ms after it began, from `from`. Bottom flap first (900ms for a full fold), the top
 * flap starting at 78% of the bottom's run (900ms for a full fold), both easing in and out. The crack stays.
 */
export function folding(t: number, from: Fold, out: Fold): boolean {
  out.crack = from.crack;
  const durB = 900 * (1 - Math.max(0, from.bottom) / 180);
  const kB = durB > 0 ? easeInOutCubic(clamp(t / durB)) : 1;
  out.bottom = from.bottom + (180 - from.bottom) * kB;
  const delayT = 0.78 * durB;
  const durT = 900 * (1 - from.top / 180);
  const kT = durT > 0 ? easeInOutCubic(clamp((t - delayT) / durT)) : 1;
  out.top = from.top + (180 - from.top) * kT;
  return t < Math.max(durB, delayT + durT);
}

// Light from above and in front (screen y points down). |L| ≈ 1.
const LY = -0.55;
const LZ = 0.83;

/**
 * Light on one side of a flap relative to lying flat (1 = as lit as the flat page).
 * flap: 1 for the top flap (turns with rotateX(−a)), −1 for the bottom (rotateX(+a)). back: the outer side.
 */
export function lum(foldedDeg: number, flap: 1 | -1, back: boolean): number {
  const a = foldedDeg * DEG;
  const ny = flap * Math.sin(a);
  const nz = Math.cos(a);
  const d = ny * LY + nz * LZ;
  return (back ? -d : d) / LZ;
}

/** How dark (0..1 before scaling) a side with this light is. */
export const darkness = (l: number): number => clamp(1 - l);
/** How bright beyond flat (0..1 before scaling): reaches 1 when the side faces the light. */
export const brightness = (l: number): number => clamp((l - 1) / (1 / LZ - 1));

/** How strongly a flap standing at this angle shades the middle (0..1 before scaling). */
export const cast = (foldedDeg: number): number => Math.sin(clamp(foldedDeg, 0, 180) * DEG);

/**
 * Whether the letter should open (true), fold (false) or stay as it is (null), from the root's
 * top and height and the viewport height. `wantOpen` is the current target.
 */
export function trigger(top: number, height: number, vh: number, wantOpen: boolean, refold: boolean): boolean | null {
  const packet = top + height * PACKET_CENTRE;
  if (!wantOpen && (packet < 0.68 * vh || (top >= 0 && top + height <= vh))) return true;
  if (wantOpen && refold && top > 0.92 * vh) return false;
  return null;
}
```

Hysteresis: it opens once the packet's centre rises above 68% of the viewport (or the whole letter is in view, for letters at the very end of a page), and folds only when its top has gone back below 92% of the viewport (nearly out of view at the bottom). Scrolling on down past an open letter never folds it.

Writes per frame while a flap moves (strings, numbers rounded to 3 decimals):

| Element | Property | Value |
|---|---|---|
| root | `--anwyn-letter-top` | `${top}deg` |
| root | `--anwyn-letter-bottom` | `${bottom}deg` |
| root | `--anwyn-letter-crack` | `${crack}` |
| top face shade / glint | `opacity` | `0.45 · darkness(lum(top, 1, false))` / `0.35 · brightness(…)` |
| top back shade / glint | `opacity` | same with `back = true` |
| bottom face / back shade / glint | `opacity` | same with `flap = −1` |
| `.anwyn-letter-cast-top` | `opacity` | `0.28 · cast(top)` |
| `.anwyn-letter-cast-bottom` | `opacity` | `0.28 · cast(bottom)` |

Thirteen string writes per frame, only while a fold is moving (about 2 seconds per open or fold). **Exception to CONVENTIONS §11.5**, stated in a comment: CSS needs strings; nothing else allocates. When a fold finishes, the inline values are removed (`style.removeProperty` / `style.opacity = ""`) so the CSS state rules take over: `folded` (180/180; the crack comes from the `[data-anwyn-cracked]` rule) or `open`.

The flap angles reach the CSS through the root variables, which `.anwyn-letter-top` and `.anwyn-letter-bottom` use in their transforms (the top flap turns with `rotateX(−top)` about its lower edge, the bottom with `rotateX(+bottom)` about its upper edge, as the lab sketch did).

## 7. Lifecycle (`index.tsx`)

- `still = useReducedMotion()`. `wantOpen` = `open ?? internalOpen` (`internalOpen` initialised from `defaultOpen`).
- Rendered state word (React state `phase`): `still` if `still`; else `folded` / `opening` / `open` / `folding`. Initial render: `open`/`defaultOpen` true → `open`; else `folded`. The server renders the same.
- **Trigger effect** (not when `still`): `observeInView(root, onView, { rootMargin: "50% 0px" })`; while in view, `subscribeScrollFrame(check)`. `check` reads `root.getBoundingClientRect()` and `window.innerHeight` (one layout read per scroll frame, allowed) and calls `trigger(...)`. A non-null result different from `wantOpen` → `request(next)`: uncontrolled sets `internalOpen`; both call `onOpenChange?.(next)` (through `useLatest`).
  - First check after mount: if `trigger` says open and the packet centre is already above the viewport top (`top + height × PACKET_CENTRE < 0`), the letter opens **without** animating (jump to `open`): you reloaded below it.
- **Focus**: `focusin` on the root while not open → `request(true)` (keyboard users tabbing to a link inside the letter open it).
- **Motion effect**, dependencies `[wantOpen, still]`: when `wantOpen` differs from where the letter is (or is heading), start the other choreography from the current `Fold` (kept in a ref; at rest it's {180, 180, crack} or {0, 0, 1}). A `createLoop({ target: root, step })` (created once per mount) advances `t += dt * 1000` and calls `opening` or `folding`; writes per §6; on finish sets `phase` to `open` or `folded`, sets `data-anwyn-cracked` (via the phase render: `cracked` React state set once when crack reaches 1) and clears inline values. Phase becomes `opening`/`folding` when a run starts.
- Time advances only in frames, so a fold paused offscreen resumes where it was.
- `still`: no trigger, no loop; phase `still` (the CSS shows it open and creased). `wantOpen` is ignored visually in `still` (always open), but `onOpenChange` is still not called (no triggers).
- `refold` read through `useLatest`.
- Height warning: in a `ResizeObserver` callback on the sheet (dev only, once): if `height / 2.88 > 1.5 × width` → `warnOnce("letter-tall", …)`.
- Cleanup: dispose loop, unsubscribe scroll, stop observers, remove the focusin listener, clear inline styles written.

## 8. Interaction summary

| Input | Result |
|---|---|
| Scroll it up into view | The wax cracks, the top flap lifts and falls open, then the bottom unfolds and settles. About 2s. |
| Scroll back up past it | Bottom folds up, then the top folds down over it; the cracked seal rejoins its halves (crack visible). About 1.6s. |
| Reverse mid-way | It turns around from where it is, at a speed matching the distance left. |
| Tab into a link inside | It opens. |
| `open` prop changes | It opens or folds. |
| Reload below it | It's already open. |

## 9. Screen readers

The letter's content is read as written, always, whatever the fold: the sheet is never hidden from the accessibility tree, and the flaps and middle paper are `aria-hidden` and `inert`. Nothing is announced on opening or folding (it's visual). The root has no role or name of its own.

## 10. Reduced motion (designed still state)

The letter lies open and flat on the page, with its two creases where it was folded and the paper's grain and soft shadow: a letter that has been read and laid down. No wax (it's on the back). No triggers, nothing moves. Content is fully live.

## 11. Touch

No gestures of its own: `touch-action` is left at `auto`. It opens from scrolling, like on desktop.

## 12. Performance budget

- Idle (folded or open): zero frames, zero timers; one shared scroll subscription only while within half a viewport of view.
- Opening/folding: about 2s of frames, 13 style writes each, no layout reads (only the scroll check reads one rect per scroll frame).
- The flaps hold two extra copies of the content: rendering cost is the content's, three times. Documented.

## 13. Edge cases

- Content with images that load later → height changes; everything is percentages, so the fold follows. Mid-animation too.
- Very short content → `--anwyn-letter-min-height` keeps it letter-shaped.
- Very tall content → works; dev warning (§2).
- Narrow container → width shrinks to fit (`max-width: 100%`); the seal and padding scale with the width (container units).
- Controlled with `open` and no `onOpenChange` → it only moves when the prop changes (document it).
- `seal={false}` → no wax; it just lies folded.
- Two letters on one page → independent; one shared scroll listener.
- StrictMode → effects run twice; the loop and subscriptions are recreated; the fold ref survives.
- Content containing focusable elements while folded: tabbing in opens it (focus is never on something hidden for long: the flaps lift within 1.1s; the focused element sits in the middle third, which is under the flaps only until they open).

## 14. Docs page (`apps/docs/app/letter/page.tsx`)

- Header "Letter"; lead: "Your words in a letter folded in three and sealed with wax. As it scrolls into view the seal cracks and it opens, one fold at a time. Scroll back up and it folds itself again."
- Hero (placed after a spacer of `min-h-[40vh]` with a small muted line "Scroll down to the letter." so it starts folded on most screens):
  ```tsx
  <Letter seal="S" className="mx-auto mt-10" style={{ "--anwyn-letter-font": "Georgia, 'Times New Roman', serif" } as CSSProperties}>
    <p>Dear reader,</p>
    <p className="mt-4">Thank you for coming all this way down the page. I make small, careful things for the web, and I would love to hear what you are making.</p>
    <p className="mt-4">Write any time. I read every letter.</p>
    <p className="mt-6 italic">Suraj</p>
  </Letter>
  ```
  plus `import "anwyn/letter.css"`.
- Blueprint caption: "One sheet in three: the top third is 0.88 of the others, so the wax can sit on its edge and hold the packet shut. Bottom folds first; the seal opens with the top."
- What it does: the fold geometry in plain words; the order of opening and folding; light and shadows; the content always readable.
- Usage: basic; controlled (a client component demo with a "Fold" / "Open" button driving `open`, rendered live); `refold={false}`; `seal={false}`; a longer letter (live demo with four paragraphs) showing any length works.
- Props table, variables table, accessibility (§9; "it opens when focus moves into it"), reduced motion (§10), notes: the two inert copies (§3 wording); "It reserves its open height, so nothing on the page moves when it opens."

## 15. Tests

`fold.node.test.ts`:
- `opening(0, {180,180,0})`: top 180, bottom 180, crack 0. At 260ms crack 1. At 1100ms top < 1. At 1000ms bottom > 150 (barely started). At 1900ms top 0 and bottom within 0.5 of 0; returns false at 1950ms.
- Bottom overshoots: some t in 1300–1900ms has bottom < 0 (settles past flat), and the minimum is > −10.
- `folding(0, {0,0,1})` then: at 900ms bottom 180; top starts after 700ms; at 1600ms top 180; returns false after.
- Reversal: from `{top: 90, bottom: 180, crack: 1}`, `folding` reaches 180/180 within 450ms + tolerance (half the distance, half the time).
- `lum(0, 1, false) = 1`, `lum(180, 1, true) = 1`, `lum(180, −1, true) = 1`; `lum(90, 1, false) < 0` (top face turned down is dark); the bottom face has its brightest point (> 1.19) near 33.5°.
- `trigger`: vh 800, H 400: `trigger(600, 400, 800, false, true)` → null (packet centre at 791.7); `trigger(330, …, false, …)` → true (centre 521.7 < 544); `trigger(700, …, true, true)` → null (700 < 736); `trigger(740, …, true, true)` → false; `trigger(740, …, true, false)` → null; a short fully visible letter (`top 100, H 300`) → true.

`letter.ssr.test.tsx`: children text appears three times (sheet + two copies) and the sheet copy is outside any `aria-hidden`; `data-anwyn-state="folded"`, `data-anwyn-theme="auto"`; `defaultOpen` → `open`; seal "Sx y" renders mark "Sx"; `seal={false}` renders no wax; identical twice.

`letter.dom.test.tsx`:
- Passthrough; `getByText` inside the sheet is accessible; flaps have `inert` and `aria-hidden`.
- Stub `root.getBoundingClientRect` to top 330, height 400 with `innerHeight` 800, run frames: `onOpenChange(true)` called, state `opening`, after `frames.run(130)` (≈2.2s) state `open`, `data-anwyn-cracked` present, inline `--anwyn-letter-top` removed.
- Then top 740: state `folding` → `folded` after ~1.7s; `refold={false}`: stays `open`.
- Controlled `open={false}` with the open trigger: `onOpenChange(true)` called, state stays `folded`; rerender with `open` true → `opening`.
- `focusin` on a link inside the sheet → opens.
- First check with top −500 (scrolled past): state `open` immediately, no `opening`.
- Reduced motion: state `still`, no frames, no scroll subscription.
- Unmount mid-opening → `assertClean()`; StrictMode.

`test/browser/letter.browser.test.ts`:
- Mount (fixture `$text:3`, seal "A") below a 150vh spacer: state `folded`; screenshot of the root (packet).
- Scroll so the letter's centre is at 50% of the viewport: within 2.5s state `open`; `framesDuring(500)` = 0 after.
- Mid-opening screenshot (at ~700ms) differs from both the folded and the open ones (the flap is in the air).
- Scroll back up so its top is at 95% of the viewport: state `folding` then `folded`; `data-anwyn-cracked` present.
- The root's height is the same folded and open (no layout shift): `boundingBox().height` equal within 1px.
- Reduced motion: state `still`, open, frames = 0.
- Dark: computed `--anwyn-letter-paper` = `#dcd5c7`.
- No console errors.

## 16. Acceptance checklist

- [ ] Folded, it reads as a real tri-folded letter: the outside of the paper, the top flap's edge with a strip of the bottom flap below it, and a convincing wax blob on the edge (domed, uneven rim, initials pressed in).
- [ ] Opening: the wax cracks along a jagged line, the upper half lifts away with the top flap; the top flap swings toward you and lands flat; then the bottom unfolds with a small settle. Light and shade move across the turning faces; the flaps shade the middle while standing.
- [ ] Open: flat page, two faint creases, live content (links work, text selects), no seams between thirds.
- [ ] Folding back is the reverse; the seal shows its crack afterwards.
- [ ] No layout shift between folded and open; any content length works; narrow screens fine.
- [ ] Screen readers read the letter once, in full, always.
- [ ] Reduced motion and no-JS: open and creased.
- [ ] Idle cost zero; frames only during a fold.
- [ ] Light and dark both look like paper; colours only from variables.
- [ ] Tests pass; no `any`; no colour literals in TSX.
