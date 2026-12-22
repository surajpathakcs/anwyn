# Anatomy

Entry `anwyn/anatomy` · component `Anatomy` · stylesheet `anwyn/anatomy.css` · class prefix `anwyn-an` · variables `--anwyn-an-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first (§1.10's two-phase `subscribeScrollFrame` was added for this piece). You own `packages/anwyn/src/anatomy/**`, `packages/anwyn/test/browser/anatomy.browser.test.ts` and `apps/docs/app/anatomy/**`. Touch nothing else.

Not to be confused with the docs **blueprints** (`blueprints.md`): those are static drawings of how each piece works, docs only. Anatomy is a library piece that draws live measurements of the user's own element, in the same drawing language.

## 1. Feel

You wrap any element, a card, a button row, a form, and when you look at it closely (hover it, tab into it, or always, if you choose) a fine technical drawing of it appears on top: its real width and height on dimension lines with small slashed ends, its padding as a softly tinted band inside a dashed line with the values written in, the gaps between its children hatched and numbered, four small square handles on its corners in a muted blue, and one tiny monospace note underneath ("card · 320 × 232 · p 20 · flex column · gap 16 · px"). The lines draw themselves in, as if a draughtsman were tracing it, and stay still. Every number is what the browser actually laid out, right now: resize the window and they change. Nothing about the element itself changes: no wrapper, no extra classes, no shifted layout. It is for designers showing their work, and for docs.

The look is our own and matches the docs blueprints (same palette, same strokes, same slashed dimension ends, same monospace). No other site's diagrams are copied.

## 2. Public API

```ts
import type { CSSProperties, ReactElement } from "react";
import type { Theme } from "../internal/media";

export interface AnatomyProps {
  /**
   * The one element to measure. Anatomy attaches a ref to it and renders nothing around it, so your
   * layout and your selectors are untouched. It must be a DOM element, or a component that passes
   * `ref` on to its root element.
   */
  children: ReactElement;
  /**
   * When the drawing shows. "hover": while the pointer is over the element or keyboard focus is inside it.
   * "always": whenever the element is on screen. Default "hover".
   */
  show?: "hover" | "always";
  /** Whether the drawing shows. Give it to control the drawing yourself (with `onOpenChange`); `show` then only decides when `onOpenChange` is called. */
  open?: boolean;
  /** Called when hovering or focusing asks to show (true) or hide (false) the drawing. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How much to draw. 0: the element only (size, padding, handles). 1: also the outlines of its child
   * elements and the gaps between them. Descendants marked with `data-anwyn-measure` are always drawn. Default 1.
   */
  depth?: 0 | 1;
  /** Units for the numbers. "px": CSS pixels. "rem": CSS pixels divided by the root font size. Default "px". */
  unit?: "px" | "rem";
  /** The name at the start of the note line. Default: the element's tag name, such as "button". */
  name?: string;
  /** Whether to write the note line under the element (name, size, padding, layout, gap, unit). Default true. */
  note?: boolean;
  /** Which palette the drawing uses. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Class names for the drawing's root. Use it to set `--anwyn-an-*` variables. */
  className?: string;
  /** Inline style for the drawing's root. Use it to set `--anwyn-an-*` variables. */
  style?: CSSProperties;
  /**
   * Where the drawing is mounted. Default `document.body`. Pass the dialog or popover element when the
   * measured element is inside a modal `<dialog>` or a popover, which sit above the rest of the page.
   */
  container?: Element | null;
}

/** Draws an element's real measurements over it: size, padding, the gaps between its children, and corner handles. */
export function Anatomy(props: AnatomyProps): React.ReactElement;
```

Defaults in the destructuring: `show = "hover"`, `depth = 1`, `unit = "px"`, `note = true`, `theme = "auto"`.

Validation (never throws, CONVENTIONS §4.5):
- `depth`: anything other than `0` is treated as `1`. `unit`: anything other than `"rem"` is `"px"`. `show`: anything other than `"always"` is `"hover"`.
- `children` that is not exactly one element (a string, a number, an array, `null`, or a `<Fragment>`): render `children` unchanged, draw nothing, and `warnOnce("anatomy-child", "Anatomy needs exactly one element as its child (not text, a list or a fragment), so it has nothing to measure.")`.
- A child that never attaches the ref to an element (a component that doesn't pass `ref` on): render it unchanged, draw nothing, and `warnOnce("anatomy-ref", "Anatomy couldn't reach an element: its child didn't attach the ref. Pass a DOM element, or a component that passes `ref` to its root element.")`.
- `container` not connected to the document: use `document.body`.

Exceptions to CONVENTIONS, stated in the code as comments:
- **Exception to CONVENTIONS §4.2**: Anatomy has no element of its own in the page, so its props don't extend an element's props. `className` and `style` go to the drawing's root (the overlay); there are no rest props and no `ref` (the wrapped element keeps its own `ref`, merged with ours).
- **Exception to CONVENTIONS §4.9**: `open` / `onOpenChange` without `defaultOpen`; `show="always"` is the uncontrolled "starts open".
- **Exception to CONVENTIONS §11.5**: while shown, each scroll frame writes up to four strings (two `translate(...)` transforms, a width and a height), only when the values changed. CSS needs strings.
- No `touch` prop (CONVENTIONS §4.7): Anatomy has no gesture and never sets `touch-action`.

## 3. Structure

### 3.1 How it avoids a wrapper (the decision)

Anatomy clones its one child and attaches a ref (`cloneElement(child, { ref })`, merged with the child's own ref). That is the only change to the page side: the element is rendered exactly where it was, with exactly its own props, so `ul > li`, `:last-child`, `:nth-child`, flex and grid placement all behave as if Anatomy weren't there.

The drawing is rendered through a React portal into `document.body` (or `container`), as a fixed-position layer that follows the element's box. A portal is the only place that is safe: any element rendered next to the child, even with `display: contents`, would still count for `:last-child` and `:nth-child`, and would be invalid inside a `<ul>` or `<tr>`. Rejected alternatives: a wrapper box (changes layout and selectors), a sibling layer (breaks sibling selectors), an `asChild` prop that merges props into the child (needs every child to accept and forward arbitrary props; a ref alone is the smallest contract), and absolute positioning inside the element (the element may not be positioned, may clip with `overflow: hidden`, and we must not change its style).

The cost of the portal is that the drawing doesn't inherit CSS variables from the element's ancestors (see §4, "Setting variables"), and that it must track the element's position itself (§8).

### 3.2 DOM

Page side (server and client), for `<Anatomy><div class="card">…</div></Anatomy>`:

```html
<div class="card">…</div>          <!-- exactly the child; nothing added -->
```

Drawing side, client only, rendered into `container ?? document.body` only while the drawing is shown or fading out (nothing at all in the body otherwise):

```html
<div class="anwyn-an {className}" data-anwyn-theme="auto" data-anwyn-state="drawing" aria-hidden="true" style="{style}">
  <div class="anwyn-an-clip" style="transform: translate(Xpx, Ypx); width: Wpx; height: Hpx">
    <svg class="anwyn-an-svg" width="320" height="232" focusable="false" style="transform: translate(xpx, ypx)">
      <defs>
        <pattern id="{uid}-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="2" y1="0" x2="2" y2="4" class="anwyn-an-hatch-line" />
        </pattern>
      </defs>
      <path class="anwyn-an-box anwyn-an-draw" pathLength="1" d="…" style="--anwyn-an-i: 0" />
      <path class="anwyn-an-pad-fill anwyn-an-fade" d="…" style="--anwyn-an-i: 1" />
      <path class="anwyn-an-pad-edge anwyn-an-fade" d="…" style="--anwyn-an-i: 2" />
      <path class="anwyn-an-part anwyn-an-fade" d="…" style="--anwyn-an-i: 2" />        (one per child)
      <path class="anwyn-an-gap anwyn-an-fade" d="…" fill="url(#{uid}-hatch)" style="--anwyn-an-i: 3" />  (one per gap)
      <path class="anwyn-an-marked anwyn-an-fade" d="…" style="--anwyn-an-i: 4" />     (one per marked descendant)
      <path class="anwyn-an-dim anwyn-an-draw" pathLength="1" d="…" style="--anwyn-an-i: 5" />  (width, height)
      <path class="anwyn-an-handle anwyn-an-fade" d="…" style="--anwyn-an-i: 6" />     (four)
      <g class="anwyn-an-label anwyn-an-fade" style="--anwyn-an-i: 7">
        <rect class="anwyn-an-chip" x y width height rx="2" />
        <text class="anwyn-an-text" x y>320</text>
      </g>
      …
    </svg>
  </div>
</div>
```

- `.anwyn-an` (the anchor) is `position: fixed` at the viewport's top-left with no size. It carries the theme, the state and the user's `className` and `style`.
- `.anwyn-an-clip` is the visible area: the viewport cut down by every ancestor of the element that clips (scroll containers, `overflow: hidden`). It has `overflow: hidden`, so the drawing disappears exactly where the element does.
- `.anwyn-an-svg` sits with its origin on the element's border-box top-left (rounded to a device pixel) and `overflow: visible`, so the dimension lines and the note draw outside its box. All drawing coordinates are CSS px relative to the element's top-left. No `viewBox` (user units are CSS px).
- Shapes are all `<path>`s with stable React keys (§7), so re-measuring updates them in place and never restarts the draw-in.
- `uid` from `useDomId("anwyn-an")`.
- `data-anwyn-state` on `.anwyn-an`: `drawing` (just shown; the draw-in is running, 900ms), `shown`, `leaving` (fading out, 180ms), `still` (shown under reduced motion). When hidden the layer is not in the DOM.

## 4. Stylesheet (`anatomy.css`, complete)

```css
/*
 * Anwyn · Anatomy. Live measurements drawn over an element, in the docs blueprint language.
 * The drawing is a fixed layer in a portal; JS moves it to follow the element. Solid strokes trace in
 * with stroke-dashoffset (pathLength 1); everything else fades in after them.
 */
@import "../internal/theme.css";

:where(.anwyn-an) {
  --anwyn-an-accent: #6d8fb3;
  --anwyn-an-soft: rgb(109 143 179 / 0.12);
  --anwyn-an-line: #9a968d;
  --anwyn-an-hatch: rgb(154 150 141 / 0.7);
  --anwyn-an-label: #6b675f;
  --anwyn-an-paper: #f6f4ee;
  --anwyn-an-handle: #ffffff;
  --anwyn-an-font: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
  --anwyn-an-font-size: 10px;
  --anwyn-an-z: 1000;
  @variant anwyn-dark {
    --anwyn-an-accent: #8eabc9;
    --anwyn-an-soft: rgb(142 171 201 / 0.14);
    --anwyn-an-line: #625f58;
    --anwyn-an-hatch: rgb(98 95 88 / 0.8);
    --anwyn-an-label: #8f8b83;
    --anwyn-an-paper: #171715;
    --anwyn-an-handle: #171715;
  }
}

.anwyn-an {
  position: fixed;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  z-index: var(--anwyn-an-z);
  pointer-events: none;
  contain: layout style;
}

.anwyn-an-clip {
  position: absolute;
  left: 0;
  top: 0;
  overflow: hidden;
  pointer-events: none;
}

.anwyn-an-svg {
  position: absolute;
  left: 0;
  top: 0;
  overflow: visible;
  pointer-events: none;
}

/* Zero specificity, so each shape's own fill (the padding tint, the handles) wins over this default. */
:where(.anwyn-an-svg path) {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.anwyn-an-box { stroke: var(--anwyn-an-accent); stroke-width: 1; }
.anwyn-an-dim { stroke: var(--anwyn-an-line); stroke-width: 0.75; }
.anwyn-an-pad-fill { fill: var(--anwyn-an-soft); fill-rule: evenodd; stroke: none; }
.anwyn-an-pad-edge { stroke: var(--anwyn-an-line); stroke-width: 0.75; stroke-dasharray: 3 2; }
.anwyn-an-part { stroke: var(--anwyn-an-line); stroke-width: 0.75; stroke-dasharray: 2 2; }
.anwyn-an-marked { stroke: var(--anwyn-an-accent); stroke-width: 0.75; stroke-dasharray: 3 2; }
/* The gap's fill is the hatch pattern, set inline (its url carries the instance's id). */
.anwyn-an-gap { stroke: none; }
.anwyn-an-hatch-line { stroke: var(--anwyn-an-hatch); stroke-width: 1; }
.anwyn-an-handle { fill: var(--anwyn-an-handle); stroke: var(--anwyn-an-accent); stroke-width: 1; stroke-linejoin: miter; }

.anwyn-an-chip { fill: var(--anwyn-an-paper); }
.anwyn-an-text {
  font-family: var(--anwyn-an-font);
  font-size: var(--anwyn-an-font-size);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  fill: var(--anwyn-an-label);
  text-anchor: middle;
  dominant-baseline: central;
}

/* Solid strokes are traced in; their resting state is fully drawn. */
.anwyn-an-draw { stroke-dasharray: 1; stroke-dashoffset: 0; }

@media (prefers-reduced-motion: no-preference) {
  .anwyn-an[data-anwyn-state="drawing"] .anwyn-an-draw {
    animation: anwyn-an-draw 480ms cubic-bezier(0.65, 0, 0.35, 1) both;
    animation-delay: calc(var(--anwyn-an-i, 0) * 40ms);
  }
  .anwyn-an[data-anwyn-state="drawing"] .anwyn-an-fade {
    animation: anwyn-an-fade 320ms ease both;
    animation-delay: calc(200ms + var(--anwyn-an-i, 0) * 40ms);
  }
  .anwyn-an-clip {
    transition: opacity 160ms ease;
  }
}

.anwyn-an[data-anwyn-state="leaving"] .anwyn-an-clip {
  opacity: 0;
}

@keyframes anwyn-an-draw {
  from { stroke-dashoffset: 1; }
}
@keyframes anwyn-an-fade {
  from { opacity: 0; }
}

@media print {
  .anwyn-an { display: none; }
}
```

Timing check: the last solid stroke (i = 5) ends at 5 × 40 + 480 = 680ms; the last fade (i = 8, the note) at 200 + 8 × 40 + 320 = 840ms. `DRAW_MS = 900` (§9) is after both, so switching to `shown` never cuts an animation short.

No `@media (scripting: none)` rule is needed: without JavaScript there is no drawing at all and the page shows the element as it is.

Variables (docs table):

| Variable | Light | Dark | What it sets |
|---|---|---|---|
| `--anwyn-an-accent` | `#6d8fb3` | `#8eabc9` | the element's outline, the corner handles, marked descendants |
| `--anwyn-an-soft` | `rgb(109 143 179 / 0.12)` | `rgb(142 171 201 / 0.14)` | the padding tint |
| `--anwyn-an-line` | `#9a968d` | `#625f58` | dimension lines, the content edge, child outlines |
| `--anwyn-an-hatch` | `rgb(154 150 141 / 0.7)` | `rgb(98 95 88 / 0.8)` | the hatching in gaps |
| `--anwyn-an-label` | `#6b675f` | `#8f8b83` | the numbers and the note |
| `--anwyn-an-paper` | `#f6f4ee` | `#171715` | the small chip behind each number |
| `--anwyn-an-handle` | `#ffffff` | `#171715` | inside of the corner handles |
| `--anwyn-an-font` | `ui-monospace, …, monospace` | same | the numbers' font (keep it monospace: chips are sized for 0.62em per character) |
| `--anwyn-an-font-size` | `10px` | same | the numbers' size; must be in px |
| `--anwyn-an-z` | `1000` | same | stacking order of the drawing layer |

These are the docs blueprint colours (`blueprints.md` §2.1: accent, soft, ink as line, label, paper, handle), so the two read as one hand. Contrast: label on its chip is 5.1:1 (light, `#6b675f` on `#f6f4ee`) and 5.3:1 (dark, `#8f8b83` on `#171715`), both above 4.5:1 (CONVENTIONS §5.8).

Setting variables: the drawing lives in a layer at the end of the page, not inside your element, so a variable set on the element's ancestors doesn't reach it. Set `--anwyn-an-*` through `className` or `style` on Anatomy, or globally on `.anwyn-an` in your own stylesheet. Say this in the docs, under Styling.

Over live content the blueprint's knock-out stroke behind text isn't enough (content can be busy), so each number sits on a small paper chip. Everything else is the blueprint language: hairline strokes, dashed construction, slashed dimension ends, square handles, lowercase monospace.

## 5. Files

```
src/anatomy/index.tsx        component: clone + ref, show logic, phases, portal, effects
src/anatomy/drawing.tsx      renders a Plan as SVG (no hooks, no DOM reads)
src/anatomy/measure.ts       DOM reads only: measure(), clippers()
src/anatomy/track.ts         DOM: watchMove() (layout-shift watcher)
src/anatomy/plan.ts          pure: Measured → Plan (shapes, labels, collisions, formatting, note)
src/anatomy/anatomy.css
src/anatomy/plan.node.test.ts
src/anatomy/anatomy.ssr.test.tsx
src/anatomy/anatomy.dom.test.tsx
```

`plan.ts` imports nothing from React and touches no DOM (CONVENTIONS §2). `measure.ts` and `track.ts` read layout and never write to the page.

## 6. Measuring (`measure.ts`)

All measurements are taken from the browser: `getBoundingClientRect()` for where things are drawn on screen, `offsetWidth`/`offsetHeight` for the layout size written in the labels (unaffected by transforms), and `getComputedStyle()` for padding, border, display, flex direction, grid tracks and gaps.

```ts
import type { Box, Sides } from "./plan";

export const MAX_PARTS = 24;
export const MAX_MARKED = 12;

/** One descendant marked with data-anwyn-measure. */
export interface Marked {
  /** Its box as drawn, relative to the measured element's top-left. */
  box: Box;
  /** The attribute's value, trimmed ("" when the attribute has no value). */
  name: string;
  /** Its layout size in CSS px (offsetWidth/offsetHeight, or the drawn size for SVG elements). */
  w: number;
  h: number;
}

export interface Measured {
  /** "box": a laid-out box (block, flex, grid, inline-block, table...). "inline": an inline element. "svg": an SVG element. "none": nothing to draw. */
  kind: "box" | "inline" | "svg" | "none";
  /** True when kind is "none" because the element has display: contents. */
  contents: boolean;
  /** The element's lowercase tag name. */
  tag: string;
  /** Drawn size: the bounding rectangle on screen, CSS px. */
  w: number;
  h: number;
  /** Layout size for the labels, CSS px. */
  sizeW: number;
  sizeH: number;
  /** Drawn px per layout px; 1 unless the element or an ancestor is scaled. */
  scaleX: number;
  scaleY: number;
  /** Layout px. Zero for inline and SVG elements. */
  padding: Sides;
  border: Sides;
  /** "flex row", "flex column", "grid 3 × 2", "grid", or "" for anything else. */
  layout: string;
  /** Computed row-gap and column-gap in layout px; 0 for "normal". */
  rowGap: number;
  columnGap: number;
  /** Line boxes of an inline element (getClientRects().length); 1 otherwise. */
  lines: number;
  /** Child element boxes (depth 1), drawn coordinates relative to the element. */
  parts: Box[];
  /** Child elements left out because of MAX_PARTS. */
  moreParts: number;
  marked: Marked[];
  /** The elements measured besides the root (parts and marked), for the ResizeObserver. */
  watched: Element[];
  /** Root font size in px, for rem. */
  rootPx: number;
}

const px = (value: string): number => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};
const sides = (cs: CSSStyleDeclaration, key: "padding" | "border"): Sides =>
  key === "padding"
    ? { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) }
    : { top: px(cs.borderTopWidth), right: px(cs.borderRightWidth), bottom: px(cs.borderBottomWidth), left: px(cs.borderLeftWidth) };
```

`measure(el: Element, depth: 0 | 1): Measured`, in this order:

1. `rect = el.getBoundingClientRect()`, `cs = getComputedStyle(el)`, `rootPx = px(getComputedStyle(document.documentElement).fontSize) || 16`, `tag = el.tagName.toLowerCase()`.
2. If `cs.display === "contents"` → kind `"none"`, `contents: true`. If `cs.display === "none"` or `rect.width < 1` or `rect.height < 1` → kind `"none"`. (Every other field zero, empty or `""`; `lines` 1; `scaleX`/`scaleY` 1.)
3. `sizeW`: `rect.width`, unless `el` is an HTMLElement whose `offsetWidth` differs from it by 1px or more (a scale or rotation), then `offsetWidth` (which ignores transforms but rounds to whole px; same for height, and for marked descendants). `scaleX = sizeW > 0 ? rect.width / sizeW : 1` (same for Y).
4. `el instanceof SVGElement` → kind `"svg"`: no padding, border, layout, gaps or parts.
5. `cs.display === "inline"` → kind `"inline"`, `lines = el.getClientRects().length`: no padding drawn (inline padding takes no vertical space and would mislead), no parts.
6. Otherwise kind `"box"`: `padding`, `border` from `sides()`. Layout: display ending in `flex` → `` `flex ${cs.flexDirection.startsWith("column") ? "column" : "row"}` ``; ending in `grid` → `cols = trackCount(cs.gridTemplateColumns)`, `rows = trackCount(cs.gridTemplateRows)`, `cols && rows ? `grid ${cols} × ${rows}` : "grid"`; else `""`. `rowGap = cs.rowGap === "normal" ? 0 : px(cs.rowGap)`, likewise `columnGap`.
7. Parts (kind `"box"` and `depth === 1`): walk `el.firstElementChild` → `nextElementSibling`. Skip a child whose computed `display` is `none` or `contents`, or whose `position` is `absolute` or `fixed` (out of flow: not part of the layout we are explaining), or whose rect is under 1 × 1. When the element itself clips (`overflow` not visible), cut each box to its padding box and skip children scrolled wholly out of it. Keep at most `MAX_PARTS`, as `{ x: r.left − rect.left, y: r.top − rect.top, w: r.width, h: r.height }`; count the rest in `moreParts`.
8. Marked (every kind except `"none"`): `el.querySelectorAll("[data-anwyn-measure]")` (descendants only), the first `MAX_MARKED` with a rect of at least 1 × 1: box relative to `rect` as above, `name = (m.getAttribute("data-anwyn-measure") ?? "").trim()`, `w`/`h` as in step 3 (cut to the padding box like the parts when the element clips).
9. `watched` = the kept part elements followed by the marked elements.

`trackCount` is pure and lives in `plan.ts` (§7) so it can be tested in Node.

`clippers(el: Element): Element[]`: the ancestors that clip the element, nearest first. Walk `el.parentElement` upward, stopping before `document.body` and `document.documentElement`. An ancestor clips when its computed `overflowX` or `overflowY` isn't `"visible"`, or its `contain` matches `/paint|strict|content/`. If the element itself is `position: fixed`, return `[]` (fixed boxes escape their ancestors' overflow); while walking, stop after an ancestor that is `position: fixed`. (A transformed ancestor would make a fixed descendant clip again; that rare case is not handled and is listed in §15.)

`measure()` and `clippers()` only read. They run at most once per frame (§9) and never inside the scroll frame.

## 7. The drawing plan (`plan.ts`, pure)

```ts
/** A box in CSS px, relative to the measured element's border-box top-left, as drawn on screen. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Sides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Which side things go on, decided from the room around the element (§8). */
export interface Flips {
  /** The width's dimension line goes under the element instead of above it. */
  widthBelow: boolean;
  /** The height's dimension line goes on the left instead of the right. */
  heightLeft: boolean;
  /** The note goes above the element instead of under it. */
  noteAbove: boolean;
}

export interface PlanOptions {
  unit: "px" | "rem";
  /** Label font size in px (from --anwyn-an-font-size). */
  fontSize: number;
  note: boolean;
  /** The `name` prop, or the element's tag. */
  name: string;
}

export type ShapeKind = "box" | "pad-fill" | "pad-edge" | "part" | "gap" | "marked" | "dim" | "handle";

export interface Shape {
  /** Stable React key. */
  key: string;
  kind: ShapeKind;
  d: string;
  /** Draw order (CSS --anwyn-an-i). */
  i: number;
}

export interface PlanLabel {
  key: string;
  text: string;
  /** Centre of the chip and the text. */
  x: number;
  y: number;
  /** Rotated 90° (reads top to bottom), for the height. */
  rotate: boolean;
  /** Chip size before rotation. */
  cw: number;
  ch: number;
  i: number;
}

export interface Plan {
  /** The element's drawn size (the svg's width and height). */
  w: number;
  h: number;
  shapes: Shape[];
  labels: PlanLabel[];
}

export const DIM = 14; // from the element's edge to a dimension line, px
export const EXT_GAP = 3; // extension lines start this far from the element
export const EXT_PAST = 3; // and run this far past the dimension line
export const SLASH = 2.5; // an end slash runs SLASH px along each axis from its centre (a 45° slash about 7px long)
export const HANDLE = 6; // corner handle size
export const NOTE = 16; // from the element's edge (or the dimension line beside it) to the note's centre
export const CHAR = 0.62; // monospace advance, em (0.6 plus the 0.02em letter-spacing)
export const CHIP_X = 3; // chip padding, each side
export const CHIP_Y = 2;
export const MIN_BAND = 6; // padding bands thinner than this get no number
export const MIN_HANDLES = 16; // no handles on elements narrower or shorter than this
export const NOTE_MIN = 360; // the note may run this wide even under a narrower element
```

### 7.1 Numbers

```ts
/** A length for a label: px to one decimal ("320", "320.5"), or rem to three ("1.5", "0.625"). */
export function format(px: number, unit: "px" | "rem", rootPx: number): string {
  const v = unit === "rem" ? Math.round((px / rootPx) * 1000) / 1000 : Math.round(px * 10) / 10;
  return String(v === 0 ? 0 : v); // never "-0"
}

/** Four sides as CSS shorthand: "24", "24 32", "24 32 16" or "24 32 16 8". */
export function shorthand(top: string, right: string, bottom: string, left: string): string {
  if (left === right) {
    if (top === bottom) return top === right ? top : `${top} ${right}`;
    return `${top} ${right} ${bottom}`;
  }
  return `${top} ${right} ${bottom} ${left}`;
}

/** Number of tracks in a computed grid-template value ("120px 120px 120px" → 3, "none" → 0). Line names in [brackets] don't count. */
export function trackCount(value: string): number {
  if (!value || value === "none") return 0;
  return value.replace(/\[[^\]]*\]/g, " ").trim().split(/\s+/).filter(Boolean).length;
}
```

Numbers carry no unit; the note ends with the unit (`· px` or `· rem`).

### 7.2 Gaps

```ts
export interface Gap extends Box {
  /** "x": a vertical band between side-by-side children; "y": a horizontal band between stacked ones. */
  axis: "x" | "y";
  /** The gap in layout px. */
  value: number;
}

/**
 * The visible space between neighbouring children: for each child, the nearest child to its right that
 * overlaps it vertically by at least 1px, and the nearest child below it that overlaps it horizontally.
 * Gaps under 0.5px (touching or overlapping children) are left out. Works for flex, grid and plain flow.
 */
export function findGaps(parts: readonly Box[], scaleX: number, scaleY: number): Gap[] {
  const out: Gap[] = [];
  for (let i = 0; i < parts.length; i++) {
    const a = parts[i];
    let right = -1, rightD = Infinity, below = -1, belowD = Infinity;
    for (let j = 0; j < parts.length; j++) {
      if (j === i) continue;
      const b = parts[j];
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const dx = b.x - (a.x + a.w);
      const dy = b.y - (a.y + a.h);
      if (overlapY >= 1 && dx >= 0.5 && dx < rightD) { right = j; rightD = dx; }
      if (overlapX >= 1 && dy >= 0.5 && dy < belowD) { below = j; belowD = dy; }
    }
    if (right >= 0) {
      const b = parts[right];
      const top = Math.max(a.y, b.y);
      out.push({ x: a.x + a.w, y: top, w: rightD, h: Math.min(a.y + a.h, b.y + b.h) - top, axis: "x", value: rightD / scaleX });
    }
    if (below >= 0) {
      const b = parts[below];
      const left = Math.max(a.x, b.x);
      out.push({ x: left, y: a.y + a.h, w: Math.min(a.x + a.w, b.x + b.w) - left, h: belowD, axis: "y", value: belowD / scaleY });
    }
  }
  return out;
}
```

(At most 24 parts, so 576 pairs: trivial, and only at measure time.) The gap numbers are the measured space between boxes, margins included: what you see. The note's `gap` is the computed CSS `gap` property. The docs say so.

### 7.3 Labels and collisions

```ts
/** True when two boxes overlap or come within `pad` px of each other. */
export function overlaps(a: Box, b: Box, pad = 2): boolean {
  return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
}
```

Chip size for a text: `cw = Array.from(text).length × CHAR × fontSize + 2 × CHIP_X`, `ch = fontSize + 2 × CHIP_Y` (10px type: 6.2px per character, chip 14px tall). The chip's box (for collisions) is `cw × ch` centred on the label point, or `ch × cw` when rotated.

Placement is greedy in a fixed priority order. Each label has a list of candidate centres; the first candidate whose box doesn't overlap an already placed box (with `pad` 2) is taken; if none fits, the label is dropped (its value is still in the note where it applies). Labels marked "always" are placed at their first candidate without checking. Priority order:

1. width (always), 2. height (always), 3. note (always), 4. padding top, right, bottom, left, 5. gaps, 6. marked tags.

### 7.4 The plan

`plan(m: Measured, o: PlanOptions, flips: Flips): Plan`. When `m.kind === "none"`: `{ w: 0, h: 0, shapes: [], labels: [] }`. Otherwise, with `w = m.w`, `h = m.h`, `f = (v) => format(v, o.unit, m.rootPx)` and these helpers:

```ts
const r2 = (v: number): number => Math.round(v * 100) / 100;
/** A rectangle path through the given corners. */
const rect = (x: number, y: number, w: number, h: number): string =>
  `M${r2(x)} ${r2(y)}H${r2(x + w)}V${r2(y + h)}H${r2(x)}Z`;
/** A 1px outline lying just inside the edges x0..x1, y0..y1, on pixel centres so it's crisp. "" if too small. */
const edges = (x0: number, y0: number, x1: number, y1: number): string => {
  const a = Math.round(x0) + 0.5, b = Math.round(y0) + 0.5, c = Math.round(x1) - 0.5, d = Math.round(y1) - 0.5;
  return c > a && d > b ? rect(a, b, c - a, d - b) : "";
};
```

Shapes, in this array order (later paints on top). Skip any shape whose `d` is `""`.

| Key | Kind | When | Path | i |
|---|---|---|---|---|
| `pad-fill` | pad-fill | kind box, some padding > 0, content box ≥ 1 × 1 | `rect(padding box) + rect(content box)` (evenodd leaves the band) | 1 |
| `pad-edge` | pad-edge | same | `edges(content box)` | 2 |
| `part-<k>` | part | each part | `edges(part)` | 2 |
| `gap-<k>` | gap | each gap from `findGaps(m.parts, m.scaleX, m.scaleY)` with w and h ≥ 1 | `rect(gap)` | 3 |
| `marked-<k>` | marked | each marked | `edges(marked.box)` | 4 |
| `box` | box | always | `edges(0, 0, w, h)` | 0 |
| `dim-w` | dim | `w ≥ 4` | below | 5 |
| `dim-h` | dim | `h ≥ 4` | below | 5 |
| `handle-0..3` | handle | `w ≥ MIN_HANDLES` and `h ≥ MIN_HANDLES` | `rect(cx − 3, cy − 3, 6, 6)` at the outline's corners (0.5, 0.5), (w′ − 0.5, 0.5), (0.5, h′ − 0.5), (w′ − 0.5, h′ − 0.5) where w′ = round(w), h′ = round(h) | 6 |

(`box` comes after the fills and outlines in the array so it paints over them, but its draw order `i` is 0: it is drawn first.)

The padding and content boxes, drawn coordinates (`b` = border, `p` = padding, `sx`/`sy` = scale):

```ts
const px0 = b.left * sx, py0 = b.top * sy, px1 = w - b.right * sx, py1 = h - b.bottom * sy; // padding box
const cx0 = px0 + p.left * sx, cy0 = py0 + p.top * sy, cx1 = px1 - p.right * sx, cy1 = py1 - p.bottom * sy; // content box
```

Dimension lines (one path each: two extension lines, the line, two 45° slashes, so the whole thing traces in as one stroke):

```ts
// Width. y is the line's position; ya..yb the extension lines.
const W = Math.round(w), H = Math.round(h);
const y = flips.widthBelow ? H + DIM + 0.5 : -DIM + 0.5;
const ya = flips.widthBelow ? H + EXT_GAP : -EXT_GAP;
const yb = flips.widthBelow ? y + EXT_PAST : y - EXT_PAST;
const x0 = 0.5, x1 = W - 0.5;
const dimW =
  `M${x0} ${ya}V${yb}M${x1} ${ya}V${yb}M${x0} ${y}H${x1}` +
  `M${x0 - SLASH} ${y + SLASH}L${x0 + SLASH} ${y - SLASH}M${x1 - SLASH} ${y + SLASH}L${x1 + SLASH} ${y - SLASH}`;

// Height, the same turned: x is the line's position.
const x = flips.heightLeft ? -DIM + 0.5 : W + DIM + 0.5;
const xa = flips.heightLeft ? -EXT_GAP : W + EXT_GAP;
const xb = flips.heightLeft ? x - EXT_PAST : x + EXT_PAST;
const y0 = 0.5, y1 = H - 0.5;
const dimH =
  `M${xa} ${y0}H${xb}M${xa} ${y1}H${xb}M${x} ${y0}V${y1}` +
  `M${x - SLASH} ${y0 - SLASH}L${x + SLASH} ${y0 + SLASH}M${x - SLASH} ${y1 - SLASH}L${x + SLASH} ${y1 + SLASH}`;
```

(Slashes are turned 45° from their line the same way as the blueprint kit's `Dim`: "/" on the width line, "\" on the height line. Coordinates are already on half pixels; pass them through `r2` when building the string.)

Labels (all `i` 7 except the note, 8):

| Key | Text | Candidates (centre) | Rule |
|---|---|---|---|
| `w` | `f(m.sizeW)` | `(W / 2, y)` if `W ≥ cw + 2 × SLASH + 4`, else `(x1 + SLASH + 3 + cw / 2, y)` (past the right end) | always; only with `dim-w` |
| `h` | `f(m.sizeH)` | rotated at `(x, H / 2)` if `H ≥ cw + 2 × SLASH + 4`; else not rotated, beside the line's middle: `(x + SLASH + 3 + cw / 2, H / 2)`, or `(x − SLASH − 3 − cw / 2, H / 2)` with `heightLeft` | always; only with `dim-h` |
| `note` | `noteText(...)` (§7.5) | centre `(cw / 2, ny)` (the chip starts at the element's left edge) with `ny` = see below | always, if `o.note` |
| `pad-top` | `f(p.top)` | `((cx0 + cx1) / 2, (py0 + cy0) / 2)` | kind box, `p.top ≥ 1`, band `p.top × sy ≥ MIN_BAND` |
| `pad-right` | `f(p.right)` | `((cx1 + px1) / 2, (cy0 + cy1) / 2)` | likewise |
| `pad-bottom` | `f(p.bottom)` | `((cx0 + cx1) / 2, (cy1 + py1) / 2)` | likewise |
| `pad-left` | `f(p.left)` | `((px0 + cx0) / 2, (cy0 + cy1) / 2)` | likewise |
| `gap-<axis>-<text>` | `f(gap.value)` | `(g.x + g.w / 2, g.y + g.h / 2)` | each gap in order; skip if a label with the same key is already placed; axis x needs `g.h ≥ ch + 4`, axis y needs `g.w ≥ cw + 4` |
| `marked-<k>` | `` `${name} ${f(w)} × ${f(h)}` `` (just `` `${f(w)} × ${f(h)}` `` when the name is "") | above its top-left `(box.x + cw / 2, box.y − ch / 2 − 3)`, then inside it `(box.x + 3 + cw / 2, box.y + 3 + ch / 2)` | each marked |

Note row: `ny = flips.noteAbove ? (flips.widthBelow ? −NOTE : −(DIM + NOTE)) : (flips.widthBelow ? H + DIM + NOTE : H + NOTE)`. (So the note always sits clear of the width's dimension line: with 10px type the chips are 14px tall and 2px apart.)

Round every label coordinate and chip size with `r2`. The returned plan is plain data: the same input gives the same output, so a re-measure that finds nothing changed produces an identical plan (§9 compares them).

### 7.5 The note

```ts
/** The one-line note: name · size · padding · layout · gap · more · unit. */
export function noteText(m: Measured, name: string, unit: "px" | "rem"): string {
  const f = (v: number): string => format(v, unit, m.rootPx);
  const out = [name, `${f(m.sizeW)} × ${f(m.sizeH)}`];
  if (m.kind === "inline") out.push(m.lines > 1 ? `inline, ${m.lines} lines` : "inline");
  const p = m.padding;
  if (p.top || p.right || p.bottom || p.left) out.push(`p ${shorthand(f(p.top), f(p.right), f(p.bottom), f(p.left))}`);
  if (m.layout) out.push(m.layout);
  if (m.rowGap || m.columnGap) out.push(m.rowGap === m.columnGap ? `gap ${f(m.rowGap)}` : `gap ${f(m.rowGap)} ${f(m.columnGap)}`);
  if (m.moreParts) out.push(`+${m.moreParts} more`);
  out.push(unit);
  return out.join(" · ");
}
```

If the note's chip would be wider than `max(W, NOTE_MIN)`, cut the text to `floor((max(W, NOTE_MIN) − 2 × CHIP_X) / (CHAR × fontSize)) − 1` characters and add "…".

Example (the harness fixture, §17): `div · 320 × 96 · p 24 32 · flex row · gap 16 · px`.

## 8. Following the element

### 8.1 The visible area and the flips

Each scroll frame (and once on every measure), in the **read** phase:

```ts
const r = target.getBoundingClientRect();
const html = document.documentElement;
let left = 0, top = 0, right = html.clientWidth, bottom = html.clientHeight;
for (let k = 0; k < clipList.length; k++) {
  const c = clipList[k];
  const cr = c.getBoundingClientRect();
  const cl = cr.left + c.clientLeft, ct = cr.top + c.clientTop; // inside the border, without scrollbars
  if (cl > left) left = cl;
  if (ct > top) top = ct;
  if (cl + c.clientWidth < right) right = cl + c.clientWidth;
  if (ct + c.clientHeight < bottom) bottom = ct + c.clientHeight;
}
const a = anchor.getBoundingClientRect(); // (0, 0) unless a transformed ancestor contains fixed boxes
const dpr = window.devicePixelRatio || 1;
```

Store these as numbers in effect scope (no objects). Then, still reading, decide the flips from the room around the element inside the visible area:

```ts
const roomTop = r.top - top, roomBottom = bottom - r.bottom, roomLeft = r.left - left, roomRight = right - r.right;
const widthBelow = roomTop < 28 && roomBottom > roomTop;
const heightLeft = roomRight < 28 && roomLeft > roomRight;
const noteAbove = roomBottom < (widthBelow ? 48 : 30) && roomTop > roomBottom;
```

Also note whether the drawn size differs from the last measure by more than 0.5px either way (a transform animation, a size change the ResizeObserver hasn't reported yet): `sizeChanged`.

In the **write** phase:

```ts
const cw = Math.max(0, right - left), ch = Math.max(0, bottom - top);
// Only when changed since the last write:
clip.style.width = `${cw}px`;
clip.style.height = `${ch}px`;
// Clip and svg both on device pixels, so hairlines stay crisp; the svg's offset is taken inside the clip.
const tx = Math.round((left - a.left) * dpr) / dpr, ty = Math.round((top - a.top) * dpr) / dpr;
clip.style.transform = `translate(${tx}px, ${ty}px)`;
const sx = Math.round((r.left - a.left) * dpr) / dpr - tx;
const sy = Math.round((r.top - a.top) * dpr) / dpr - ty;
svg.style.transform = `translate(${sx}px, ${sy}px)`;
clip.style.visibility = cw > 0 && ch > 0 ? "" : "hidden";
```

Then: if `sizeChanged`, `requestMeasure()`; else if any flip changed, re-plan with the last `Measured` and the new flips and publish (§9). `clip` and `svg` come from refs and may not exist yet (the plan hasn't rendered); skip the writes then; the layout effect in §9 applies them after the render.

### 8.2 Moves without a scroll (`track.ts`)

Content above the element can grow (an image loads, a font swaps, an accordion opens) and move it without any scroll, resize or size change. `watchMove` catches that with an IntersectionObserver whose root margin hugs the element's current box: any move changes how much of the element is inside that box, which crosses the threshold and fires.

```ts
export interface MoveWatch {
  /** Stops watching for 200ms after the last call (scrolling moves the element too; the scroll frame handles that). */
  pause(): void;
  /** Stops for good. */
  stop(): void;
}

/** Calls `onMove` when `el` moves on screen for any reason other than a scroll or a resize. */
export function watchMove(el: Element, onMove: () => void): MoveWatch {
  let io: IntersectionObserver | null = null;
  let timer = 0;
  let stopped = false;
  const disarm = (): void => {
    io?.disconnect();
    io = null;
  };
  const arm = (threshold: number): void => {
    disarm();
    if (stopped) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const html = document.documentElement;
    const margin = `${-Math.floor(top)}px ${-Math.floor(html.clientWidth - (left + width))}px ${-Math.floor(html.clientHeight - (top + height))}px ${-Math.floor(left)}px`;
    let first = true;
    const seen = (entries: IntersectionObserverEntry[]): void => {
      const ratio = entries[entries.length - 1]?.intersectionRatio ?? 0;
      if (first) {
        first = false;
        // The browser's own ratio for "where it is now" becomes the line a move must cross.
        if (ratio > 0 && ratio !== threshold) arm(ratio);
        return;
      }
      onMove();
      arm(1);
    };
    try {
      io = new IntersectionObserver(seen, { root: document, rootMargin: margin, threshold });
    } catch {
      io = new IntersectionObserver(seen, { rootMargin: margin, threshold }); // browsers without a document root
    }
    io.observe(el);
  };
  const rearm = (): void => {
    timer = 0;
    arm(1);
  };
  arm(1);
  return {
    pause() {
      disarm();
      clearTimeout(timer);
      timer = window.setTimeout(rearm, 200);
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      disarm();
    },
  };
}
```

With a margin that makes the root box the element's own box (floors round it outward), a still element is fully inside (ratio 1); a move of even 1px takes part of it out, the ratio drops below the threshold, and the callback fires. An element partly above the viewport gets a positive top margin, so the root box still contains it whole. Arming allocates one observer and one string: it happens only on measure and after a move, never per frame.

After a move, `measureNow` writes the new position itself (`apply()`): a plain move changes no number, so React has nothing to re-render.

`watchMove(target, requestMeasure)` runs only while the drawing is shown and the element is in view. The scroll frame's read calls `move.pause()`.

## 9. Lifecycle (`index.tsx`)

```ts
const HIDE_MS = 150; // pointer grace after leaving
const LINGER_MS = 2000; // a touch keeps it shown this long after lifting
const DRAW_MS = 900; // drawing → shown
const LEAVE_MS = 180; // leaving → removed
```

State (React): `target: Element | null` (set by the ref), `mounted`, `hovered`, `inView`, `phase: "hidden" | "drawing" | "shown" | "leaving" | "still"`, `plan: Plan | null`. Everything else lives in effect scope.

Render:

```tsx
const valid = isValidElement(children) && children.type !== Fragment;
const childRef = valid ? (children.props as { ref?: Ref<Element> }).ref : undefined;
const nodeRef = useRef<Element | null>(null);
const attach = useCallback((node: Element | null) => {
  nodeRef.current = node;
  setTarget(node);
}, []);
const ref = useMergedRefs<Element>(childRef, attach);
// ...all hooks first; no early return before them...
const wantShown = open ?? (show === "always" || hovered);
const visible = wantShown && inView && target !== null;
const page = valid ? cloneElement(children as ReactElement<{ ref?: Ref<Element> }>, { ref }) : children;
const host = mounted ? (container?.isConnected ? container : document.body) : null;
return (
  <>
    {page}
    {host && valid && (visible || phase !== "hidden")
      ? createPortal(
          <div ref={anchorRef} className={cx("anwyn-an", className)} data-anwyn-theme={theme} data-anwyn-state={phase === "hidden" ? undefined : phase} aria-hidden="true" style={style}>
            {phase !== "hidden" && plan ? (
              <div ref={clipRef} className="anwyn-an-clip">
                <svg ref={svgRef} className="anwyn-an-svg" width={Math.max(1, plan.w)} height={Math.max(1, plan.h)} focusable="false">
                  <Drawing plan={plan} hatchId={`${uid}-hatch`} />
                </svg>
              </div>
            ) : null}
          </div>,
          host,
        )
      : null}
  </>
);
```

`mounted` is false on the server and on the first client render, so both render only the child (CONVENTIONS §7.3). `document` is read only when `mounted`.

Effects (dependencies in brackets; props and state used inside but not listed are read through `useLatest`):

1. **Mount** `[]`: `setMounted(true)`. Then, if `valid` and `nodeRef.current` is not an `Element` (refs attach before effects run), `warnOnce("anatomy-ref", …)`. If not `valid`, `warnOnce("anatomy-child", …)`.
2. **Hover and focus** `[target, show]`, only when `show === "hover"` (controlled or not):
   ```ts
   let pointerIn = false, focusIn = false, last = false, timer = 0;
   const apply = (): void => {
     const next = pointerIn || focusIn;
     if (next === last) return;
     last = next;
     if (openRef.current === undefined) setHovered(next); // uncontrolled
     onOpenChangeRef.current?.(next); // both
   };
   const later = (ms: number, fn: () => void): void => {
     clearTimeout(timer);
     timer = window.setTimeout(fn, ms);
   };
   const focusVisible = (node: EventTarget | null): boolean => {
     try {
       return node instanceof Element && node.matches(":focus-visible");
     } catch {
       return true; // a browser without :focus-visible: any focus counts
     }
   };
   ```
   Listeners on the target (one `AbortController`, `{ signal }`), none on window or document:
   - `pointerenter`, not touch: `clearTimeout(timer); pointerIn = true; apply()`.
   - `pointerleave`, not touch: `later(HIDE_MS, () => { pointerIn = false; apply(); })`.
   - `pointerdown`, touch: `clearTimeout(timer); pointerIn = true; apply()`.
   - `pointerup` and `pointercancel`, touch: `later(LINGER_MS, () => { pointerIn = false; apply(); })`.
   - `focusin`: if `focusVisible(event.target)`: `focusIn = true; apply()`.
   - `focusout`: if `event.relatedTarget` is not a `Node` inside the target: `focusIn = false; apply()`.
   Cleanup: abort, `clearTimeout(timer)`, and if `last` was true and uncontrolled, `setHovered(false)`. No handler ever calls `preventDefault()` or `stopPropagation()`: the element's own handlers and the page's scrolling are untouched.
3. **In view** `[target, wantShown]`: when both, `observeInView(target, setInView, { rootMargin: "100px" })`; otherwise `setInView(false)`. (So nothing observes a hidden element in hover mode.)
4. **Phase** `[visible, still]`:
   ```ts
   let timer = 0;
   const p = phaseRef.current;
   if (visible) {
     if (still) setPhase("still");
     else if (p === "shown" || p === "leaving" || p === "still" || (showRef.current === "always" && drawnRef.current)) setPhase("shown");
     else {
       setPhase("drawing");
       timer = window.setTimeout(() => setPhase("shown"), DRAW_MS);
     }
     drawnRef.current = true;
   } else if (p !== "hidden") {
     if (still || !inViewRef.current) setPhase("hidden"); // reduced motion, or it left the screen: no fade
     else {
       setPhase("leaving");
       timer = window.setTimeout(() => setPhase("hidden"), LEAVE_MS);
     }
   }
   return () => clearTimeout(timer);
   ```
   So hover mode draws itself in on every show (like the blueprint cards), and "always" draws in the first time the element comes into view and simply reappears after that. Coming back during `leaving` returns to `shown` without redrawing.
5. **Clear** `[phase]`: when `phase === "hidden"`, `setPlan(null)`.
6. **Tracking** `[target, visible, depth, unit, note, name]`, only when `visible`:
   - `const anchor = anchorRef.current` (rendered in the same commit that made `visible` true). If null, return.
   - `let measured: Measured | null = null; let clipList: Element[] = []; let measureRaf = 0;` plus the numbers of §8.1 and the current `Flips`.
   - `requestMeasure = () => { if (!measureRaf) measureRaf = requestAnimationFrame(measureNow); }`.
   - `measureNow()`: `measureRaf = 0`; `const m = measure(target, depth)`; if `m.contents`, `warnOnce("anatomy-contents", "Anatomy: the element has display: contents, so it has no box to measure. Put Anatomy on an element that has a box.")`; `clipList = clippers(target)`; `fontSize = readCssNumber(anchor, "--anwyn-an-font-size", 10)`; read the position (§8.1); `measured = m`; re-observe: `ro.disconnect(); ro.observe(target); m.watched.forEach((el) => ro.observe(el))`; `publish()`.
   - `publish()`: `const next = plan(measured, { unit, fontSize, note, name: name ?? measured.tag }, flips)`; compare `JSON.stringify(next)` with the last published string (this runs at measure time only, never per frame); if different, `setPlan(next)`.
   - Watchers: `const ro = new ResizeObserver(requestMeasure)` (its first callback after `observe` also lands here; `requestMeasure` coalesces); `const mo = new MutationObserver(requestMeasure)` on the target with `{ childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "data-anwyn-measure"] }`; a capturing passive `scroll` listener on the target (`requestMeasure`: the element or something inside it scrolled its own content, so children moved relative to it); `const move = watchMove(target, requestMeasure)`; `const unsubscribe = subscribeScrollFrame(read, write)` (§8.1; `read` also calls `move.pause()`).
   - `applyRef.current = write` (see 7); `requestMeasure()`.
   - Cleanup: `unsubscribe()`, `move.stop()`, `ro.disconnect()`, `mo.disconnect()`, remove the scroll listener, `cancelAnimationFrame(measureRaf)`, `applyRef.current = noop`.
   Anatomy never writes to the target or its descendants, so its own work can't trigger the MutationObserver or the ResizeObserver: no feedback loop.
7. **Apply after render** `useIsoLayoutEffect(() => applyRef.current(), [plan, phase])`: a newly rendered clip and svg get their position before the browser paints, from the numbers already read (no flash at 0, 0).

Reduced motion: `still = useReducedMotion()`. It changes only the phase (`still` instead of `drawing`/`shown`, `hidden` instead of `leaving`); the CSS media query already stops the animations.

StrictMode: every effect is symmetrical (observers, listeners, timers, rAF and the scroll subscription are created in the effect and released in its cleanup), so the second run starts clean. `drawnRef` surviving the first run means "always" mode skips the draw-in on StrictMode's second run only if the first run already set it; that is acceptable (the drawing still appears complete).

## 10. Interaction summary

| Input | Result |
|---|---|
| Pointer enters the element (hover mode) | The drawing traces itself in: outline, padding, children, gaps, dimensions, handles, then the numbers and the note (under a second). |
| Pointer leaves | After 150ms it fades out (180ms). Coming back first cancels it. |
| Tab to something inside the element (hover mode) | Shown while focus stays inside (only for keyboard focus: `:focus-visible`). |
| Touch the element (hover mode) | Shown; it stays 2s after the finger lifts. Taps and scrolls work as usual. |
| `show="always"` | Shown whenever the element is on screen; traced in the first time. |
| `open` given | Shown exactly when `open` is true. Hover and focus only call `onOpenChange`. |
| The element resizes, its padding or children change, it scrolls, content above it moves it | The numbers and lines follow within a frame. |
| The element scrolls out of its scroll container | The drawing is clipped with it. |

## 11. Keyboard and screen readers

- Anatomy adds nothing focusable and never moves focus. It sets no `tabindex`. Keyboard users see the drawing when they tab into the element (hover mode), because focus inside counts as looking at it. An element with nothing focusable inside can only show its drawing to keyboard users with `show="always"` or `open`; the docs say so.
- No keys of its own.
- Screen readers: the wrapped element is exactly the child, in the same place, with the same attributes and the same accessible name and role. The drawing layer is `aria-hidden="true"`, holds no focusable element, its svg is `focusable="false"`, and it sits at the end of `<body>` (or `container`), so it is never read, not even its numbers. Nothing is announced when it shows. (The measurements are a visual aid; their information is not needed to use the element.)

## 12. Reduced motion (designed still state)

The drawing appears complete at once, the way a finished spec sheet lies on a desk: every line, number and handle in place, no tracing, no fading in or out. It disappears at once when you leave. It still follows the element (that's information, not motion). `data-anwyn-state="still"`.

## 13. Touch

No gesture, no `touch-action`, no `preventDefault()`. A touch on the element shows the drawing (hover mode) and it lingers 2s after the finger lifts; scrolling and taps on links or buttons inside work exactly as before. The drawing never takes pointer events (`pointer-events: none` all the way down).

## 14. Performance budget

- Not shown: zero frames, zero timers, zero observers. Hover mode keeps seven listeners on the element; "always" mode keeps one IntersectionObserver.
- Shown and nothing changing: zero frames, zero timers (after the 900ms draw timer), observers idle.
- Per scroll frame per shown instance: one rect read for the element, one for the anchor, one per clipping ancestor (usually 0 to 2); at most four style writes, only when values changed; all instances read before any writes (FOUNDATION §1.10). Under 0.2ms.
- A full measure (24 parts, 12 marked): under 1ms of reads; `plan` under 0.3ms; the React commit of up to about 120 SVG nodes under 2ms. At most once per frame (`requestMeasure` coalesces). Content that rewrites its own inline styles every frame makes Anatomy re-measure every frame while shown; documented.
- The draw-in is CSS only: no JavaScript frames.
- No allocations in the scroll frame except the transform strings when they change (exception above).

## 15. Edge cases

- **Zero size** (collapsed, `display: none`, a hidden tab panel): kind "none", nothing drawn; the ResizeObserver brings it back when a size appears.
- **`display: contents`**: no box, so nothing is drawn, with the dev warning (§9). Put Anatomy on a child that has a box.
- **Inline elements**: the bounding box, its size and handles; no padding or children; the note says `inline` or `inline, 2 lines`. The outline is the bounding rectangle of all its line boxes.
- **SVG elements**: box, size and handles from the rectangle; marked descendants work; no padding, no children.
- **Transforms** (scale, translate, rotate on the element or an ancestor): lines follow the box as drawn on screen (the axis-aligned bounding box), numbers stay the element's own CSS size (`offsetWidth`), so a card scaled to 1.05 on hover still reads 320. Rotated elements get their axis-aligned bounds; the drawing doesn't rotate with them (documented limitation). A transform animation is caught by the scroll frame's `sizeChanged` check only when a scroll or resize happens; otherwise by the ResizeObserver not at all: document "Anatomy re-measures transform animations at the next change it can see; for a steady drawing, measure elements at rest."
- **Scrolling containers**: the drawing is clipped to every clipping ancestor (§8.1) and follows scrolls inside them (the shared scroll listener captures every scroll). If the element itself scrolls its content, its children are re-measured.
- **Fixed and sticky elements**: followed every scroll frame, since the position is read from the element itself; a fixed element ignores its ancestors' clipping.
- **A transformed ancestor of the drawing layer** (a `container` inside a transformed element): the anchor's own rect gives the offset of that containing block, which the write subtracts. Scale or rotation on it is not handled.
- **Inside a modal `<dialog>` or a popover** (top layer): pass `container={dialogElement}`; otherwise the drawing renders under the dialog.
- **Grid with empty cells**: the gap to the nearest neighbour is the space across the empty cell; it is drawn and labelled as such.
- **More than 24 children**: the first 24 are drawn, the note says `+N more`. More than 12 marked descendants: the first 12.
- **Many instances**: each has its own observers only while shown; hidden ones cost listeners only. They share one scroll listener.
- **Child changes** (a different element after a re-render): the ref callback updates `target`; every effect restarts on the new element.
- **The child's own ref**: object refs and callback refs (with React 19 cleanup functions) both still receive the element.
- **Server components in Next**: pass a plain element as the child (`<Anatomy><article>…</article></Anatomy>`), or a client component that forwards `ref`. A server component as the direct child can't take a ref; Anatomy warns (`anatomy-ref`).
- **Page-level selectors**: while shown, one element sits at the end of `<body>`, so a selector like `body > :last-child` sees it. Nothing is added while hidden.
- **Print**: the drawing is hidden.
- **StrictMode and fast remounts**: as §9.

## 16. Docs page (`apps/docs/app/anatomy/page.tsx`)

Replace the stub completely, following CONVENTIONS §16. The page is a server component; the demos that need state live in one small client component in `apps/docs/app/anatomy/demos.tsx` (`"use client"`).

- Header "Anatomy"; lead: "Wrap any element and Anwyn draws its real measurements over it: its size, its padding and the gaps between its children. Your markup gets no wrapper."
- `import "anwyn/anatomy.css"` at the top.
- Hero (leave room above and to the right for the dimension lines):
  ```tsx
  <Anatomy show="always" name="card">
    <article className="mx-auto mt-16 flex w-full max-w-[18rem] flex-col gap-4 rounded-xl border border-rule bg-background p-5">
      <img src="/samples/p1050.jpg" width={900} height={1100} alt="Pale sea stacks in a dark green cove under a cloudy sky" className="aspect-[4/3] w-full rounded-lg object-cover" data-anwyn-measure="photo" />
      <div className="flex flex-col gap-1">
        <h3 className="font-medium">The cove, early</h3>
        <p className="text-sm text-muted">Sea stacks under a low sky</p>
      </div>
    </article>
  </Anatomy>
  ```
- Blueprint: `<Blueprint slug="anatomy">The numbers are read from the live element: its box, its padding and the space between its children. The drawing sits in its own layer above the page, so your markup gains no wrapper.</Blueprint>`
- What it does (three short paragraphs): it measures what the browser laid out (size, padding, the gaps you see) and redraws when anything changes; it adds nothing around your element, so selectors and layout stay exactly as they were, and the drawing lives in a layer above the page; it shows on hover or focus by default, or always, or when you say.
- Usage snippets:
  1. Basic, hover: `<Anatomy><button className="…">Save</button></Anatomy>`.
  2. Live demo (in `demos.tsx`): a row of three buttons in a `flex gap-3` container wrapped in `<Anatomy>`, with the muted line "Hover the row." below it.
  3. Always shown: `show="always"`.
  4. Marking parts: `data-anwyn-measure="avatar"` on any descendant draws its box and size with that name.
  5. `unit="rem"` and `depth={0}`.
  6. Controlled (live in `demos.tsx`): a checkbox "Show measurements" driving `open` on a small form (a label, an input and a button in a `flex flex-col gap-2 p-4` box).
- Props table: every prop of §2 (copy the JSDoc).
- Styling: the variables table of §4; then "The drawing lives in a layer at the end of the page, not inside your element, so set these variables with `className` or `style` on Anatomy, or on `.anwyn-an` in your stylesheet, not on a parent of the element." and "Keep the font monospace: the number chips are sized for it."
- Accessibility: §11 in plain words; keyboard: "Tab into the element to see its drawing; it has no keys of its own."; touch: §13.
- Reduced motion: §12 in one paragraph.
- Notes: gap numbers are the space you see between boxes (margins included), while the note shows the CSS `gap`; transforms (§15); dialogs and popovers (`container`); "Measures with getBoundingClientRect and getComputedStyle, follows changes with ResizeObserver, MutationObserver and the page's scroll; costs nothing while hidden."
- Photo credits: end the page with `<PhotoCredits files={["p1050.jpg"]} />` (FOUNDATION §6.2, §6.3a).

## 17. Tests

`plan.node.test.ts`:
- `format`: `format(320, "px", 16)` "320"; `format(320.46, "px", 16)` "320.5"; `format(-0.04, "px", 16)` "0"; `format(24, "rem", 16)` "1.5"; `format(10, "rem", 16)` "0.625"; `format(320, "rem", 20)` "16".
- `shorthand`: ("24","24","24","24") "24"; ("24","32","24","32") "24 32"; ("24","32","16","32") "24 32 16"; ("1","2","3","4") "1 2 3 4".
- `trackCount`: "120px 120px 120px" 3; "none" 0; "" 0; "[a] 100px [b] 200px [c]" 2.
- `findGaps`: three 64 × 48 boxes at x 32, 112, 192, y 24 → exactly two gaps, axis x, at x 96 and 176, w 16, h 48, value 16; a 2 × 2 grid (80 × 40 boxes, column gap 16, row gap 8) → two x gaps (value 16) and two y gaps (value 8); two touching boxes → none; scale 2 → values halve; one box → none.
- `overlaps`: touching boxes overlap with pad 2; boxes 3px apart don't.
- `noteText` for the fixture's `Measured` (below): `"div · 320 × 96 · p 24 32 · flex row · gap 16 · px"`; with `unit "rem"`: `"div · 20 × 6 · p 1.5 2 · flex row · gap 1 · rem"`; inline with 2 lines: contains `inline, 2 lines`; `moreParts 3`: contains `+3 more`.
- `plan` for the fixture: the harness box as a `Measured` literal (kind box, 320 × 96, scale 1, padding 24/32/24/32, border 0, layout "flex row", gaps 16/16, parts at x 32, 112, 192, y 24, 64 × 48, marked `[{ box: { x: 192, y: 24, w: 64, h: 48 }, name: "third", w: 64, h: 48 }]`, rootPx 16), options `{ unit: "px", fontSize: 10, note: true, name: "div" }`, no flips:
  - shape keys, in order: `pad-fill, pad-edge, part-0, part-1, part-2, gap-0, gap-1, marked-0, box, dim-w, dim-h, handle-0, handle-1, handle-2, handle-3`;
  - `box` d = `M0.5 0.5H319.5V95.5H0.5Z`;
  - label texts: `320`, `96`, the note, `24` (top), `32` (right), `24` (bottom), `32` (left), `16` (once), `third 64 × 48`;
  - the `w` label at (160, −13.5), the `h` label at (334.5, 48) rotated, the note at y 112;
  - no two placed label boxes overlap (check every pair with `overlaps(a, b, 0)` false).
- Flips: `widthBelow` puts the `w` label at y 110.5 and the note at y 126; `heightLeft` puts the `h` label at x −13.5; `noteAbove` (with the width above) puts the note at y −30.
- Tiny element (10 × 10, no padding): no handles; the `w` label sits right of the line's end (x > 10); the `h` label is not rotated and sits right of the line (x > 10 + DIM), with no overlap between the `w`, `h` and note labels.

(Why the three "always" labels can't collide: the width label lives above the element (or below it with `widthBelow`) and never lower than y −6.5 (or higher than H + 7.5); the height label lives within the element's own rows (y 0 to H, or H/2 ± 7); the note sits at least NOTE px beyond the width line or the element. Keep these constants if you change the layout.)
- Many layouts: 200 random layouts from `mulberry32(1)` (inline a copy of the PRNG in the test or import it from `../internal/math`): element 40–600 × 30–400, 0–12 parts on a random flex-wrap grid, random padding 0–40; for each, no two placed label boxes overlap and every shape `d` is non-empty and contains no `NaN`.

`anatomy.ssr.test.tsx`:
- `renderToString(<Anatomy><button className="b" type="button">Go</button></Anatomy>)` equals `renderToString(<button className="b" type="button">Go</button>)` exactly (nothing added, nothing removed); also with `show="always"`, `open`, `theme="dark"`.
- Same inside `<ul><Anatomy><li>a</li></Anatomy><li>b</li></ul>`: output equals the plain list.
- A string child renders the string; two renders identical; no `anwyn-an` anywhere in the output.

`anatomy.dom.test.tsx` (setup per test: `resize(child, 320, 96)` and inline padding `24px 32px` on the child; give each part a rect by assigning `getBoundingClientRect` on it; timers are real, so wait with small `await` delays):
- The DOM inside the render container equals the bare child's (`container.innerHTML` compared with a separate render of the child alone).
- The child's own object ref and callback ref both receive the element; its `onClick` still fires.
- Hover: before, `document.querySelector(".anwyn-an")` is null. `pointerenter` (a `PointerEvent` with `pointerType: "mouse"`) on the child, `intersect(child, true)`, `frames.step()` twice → `.anwyn-an` exists with `aria-hidden="true"`, `data-anwyn-state="drawing"`, `data-anwyn-theme="auto"`, a `path.anwyn-an-box`, four `path.anwyn-an-handle`, and `text` elements reading `320` and `96`. After 950ms: `shown`. `pointerleave`, wait 400ms → `.anwyn-an` is gone.
- Focus: stub `Element.prototype.matches` to return true for `":focus-visible"` (jsdom may not support it), focus a button inside the child → shown; blur to an element outside → hidden (after the leave time).
- Touch: `pointerdown` with `pointerType: "touch"` → shown; `pointerup` → still shown after 1s, gone after 2.4s.
- `show="always"`: shown once `intersect(child, true)`; no hover listeners needed.
- Controlled: `open={false}` with `onOpenChange` spy: `pointerenter` → spy called with `true`, nothing shown; rerender `open={true}` → shown.
- Reduced motion (`setMedia("(prefers-reduced-motion: reduce)", true)`): shown → `data-anwyn-state="still"`; `pointerleave` → gone right after the 150ms grace (no 180ms fade).
- `className="mine"` and `style={{ "--anwyn-an-accent": "red" }}` land on `.anwyn-an`, not on the child.
- `theme="dark"` → `data-anwyn-theme="dark"` on `.anwyn-an`.
- The overlay contains no element matching `a, button, input, select, textarea, [tabindex]`; the svg has `focusable="false"`.
- A child with `style={{ display: "contents" }}`: one `console.warn` starting `[anwyn] Anatomy: the element has display: contents`, nothing drawn, no throw.
- A component child that ignores `ref`: one warning (`anatomy-ref`), the child renders.
- A string child: one warning (`anatomy-child`), the string renders.
- Changing the child's padding style triggers a re-measure (the MutationObserver) and the `24` labels become `12`.
- Unmount while shown → `assertClean()` (no frames, timers, observers or listeners left); StrictMode render, show, hide, unmount → `assertClean()`.

`test/browser/anatomy.browser.test.ts` (default props: `show: "always"`, `children: "$box"`):
- Mount; within 1.2s `.anwyn-an` has `data-anwyn-state="shown"`. The texts in `.anwyn-an text` include `320`, `96`, `24`, `32`, `16` (exactly once), `third 64 × 48`, and `div · 320 × 96 · p 24 32 · flex row · gap 16 · px`.
- Alignment: the bounding box of `path.anwyn-an-box` is within 1px of `#box`'s on every side. The `#box-c` outline (`path.anwyn-an-marked`) within 1px of `#box-c`.
- Layout untouched: `#box`'s parent is `#stage`; `#box-c` matches `:last-child`; `#box` is 320 × 96.
- Scroll the page by 200px: after two animation frames the outline is still within 1px of `#box`.
- Layout shift without scroll: set `html { overflow-anchor: none }`, then grow `#spacer-top` by 50px with `page.evaluate`; within 3 frames the outline is again within 1px (the move watcher).
- Resize: set `#box` width to 400px → within 2 frames a text reads `400`.
- Clipping: make `#stage` `overflow: auto; height: 60px` → `.anwyn-an-clip`'s box lies within `#stage`'s client box.
- Hover mode (`show` omitted): no `.anwyn-an`; move the mouse onto `#box` → `.anwyn-an` with state `drawing`; move it away → gone within 500ms.
- Idle: after `shown`, `framesDuring(500)` = 0.
- Reduced motion: state `still` at once; `document.getAnimations().length` = 0.
- Dark: computed `--anwyn-an-accent` on `.anwyn-an` = `#8eabc9`.
- Unmount: `.anwyn-an` gone; `framesDuring(500)` = 0. No console errors throughout.

## 18. Acceptance checklist

- [ ] Wrapping an element changes nothing about it: same DOM position, same classes, same layout, same selectors (`ul > li`, `:last-child`), same accessible name and role.
- [ ] The drawing reads as a calm technical sheet: hairline accent outline, slashed dimension ends, a soft padding band inside a dashed edge, hatched gaps, square handles, small monospace numbers on paper chips; the same hand as the docs blueprints, in light and dark.
- [ ] Every number is the browser's: resizing the window, changing padding or adding a child updates it within a frame; scaled elements still read their CSS size.
- [ ] It stays exactly on the element while the page or a scroll container scrolls, for fixed and sticky elements, and after content above it moves.
- [ ] No overlapping labels; small elements keep their numbers outside the lines; dimension lines flip to the side with room near the viewport's edges.
- [ ] Hover (and keyboard focus inside) shows it with a gentle trace-in under a second; leaving fades it out; touch shows it and lets go after 2s; nothing ever blocks a click or a scroll.
- [ ] Reduced motion: appears and disappears at once, complete.
- [ ] Screen readers read the element exactly as before; the drawing is never read and never focusable.
- [ ] Idle cost zero; nothing at all in the DOM while hidden; no layout reads after writes.
- [ ] SSR output identical to the bare child; no hydration warnings; StrictMode clean.
- [ ] Tests pass; no `any`; no colour literals in TSX.
