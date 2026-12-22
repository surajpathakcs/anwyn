# Lit text

Entry `anwyn/lit-text` · component `LitText` · stylesheet `anwyn/lit-text.css` · class prefix `anwyn-lit` · variables `--anwyn-lit-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first. You own `packages/anwyn/src/lit-text/**`, `packages/anwyn/test/browser/lit-text.browser.test.ts` and `apps/docs/app/lit-text/**`. Touch nothing else.

## 1. Feel

A sentence that reads itself to you. As it scrolls up the screen its words come up out of the page one after another, in reading order, the way a line of light passes over them; scroll back and they sink again. The change is soft (a short ramp of a few words is always half-lit, never a hard edge) and tied exactly to the scroll, so it feels like you're doing it, not watching it. It's your text, with your styles, links and emphasis intact. It comes from the owner's own tagline section, made reusable and robust.

## 2. Public API

```ts
import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { Theme } from "../internal/media";

/** Elements LitText can render as. */
export type LitTextTag = "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "blockquote";

export interface LitTextProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The text. Strings, numbers and ordinary elements (links, <em>, <strong>, <br>...) inside it keep working; each word lights on its own. */
  children: ReactNode;
  /** Which element to render. Default "p". */
  as?: LitTextTag;
  /** Ref to the rendered element. */
  ref?: Ref<HTMLElement>;
  /** Where on the screen the first word starts to light, as a fraction of the viewport height from the top. Default 0.85. */
  start?: number;
  /** Where on the screen the text's last line finishes lighting, as a fraction of the viewport height from the top. Default 0.45. */
  end?: number;
  /** How many words are part-lit at once (the softness of the edge), 1 to 12. Default 3. */
  spread?: number;
  /** Once fully lit, stay lit (don't dim again on the way back). Default false. */
  once?: boolean;
  /** Which palette the dimmed words use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** Text that lights up word by word as it scrolls past, and dims again when you scroll back. */
export function LitText(props: LitTextProps): React.ReactElement;
```

Validation: `start` and `end` clamped to [−1, 2]; if `start <= end`, they are swapped and `warnOnce("lit-range", "LitText: start should be lower on the screen than end (a bigger number); swapped them.")`; if still equal, `end = start − 0.1`. `spread` rounded and clamped to [1, 12].

Exception to CONVENTIONS §4.2: the root is polymorphic, so props extend `HTMLAttributes<HTMLElement>` (not `ComponentPropsWithRef<"div">`) plus an explicit `ref?: Ref<HTMLElement>`. Element-specific attributes such as `cite` on blockquote are not typed; pass them via spread if needed.

## 3. DOM

```html
<p class="anwyn-lit {className}" data-anwyn-theme="auto" data-anwyn-state="idle"
   style="--anwyn-lit-n: 14; --anwyn-lit-spread: 3; {style}" {...rest} ref>
  <span class="anwyn-lit-w" style="--anwyn-lit-i: 0">The</span> <span class="anwyn-lit-w" style="--anwyn-lit-i: 1">difference</span>
  ...
  <a href="/work"><span class="anwyn-lit-w" style="--anwyn-lit-i: 9">attention</span> <span class="anwyn-lit-w" style="--anwyn-lit-i: 10">to</span></a>
  ...
</p>
```

- Whitespace between words stays as text nodes exactly as given, so wrapping, justification and copy-paste are unchanged.
- `--anwyn-lit-p` (progress, 0 to 1) is written on the root by JS; its CSS default is 0.
- `data-anwyn-state`: `idle` (server and before the first measurement), `live` (following the scroll), `done` (`once` and fully lit: frozen lit), `still` (reduced motion: fully lit).
- No roles, labels or duplicate copies: the text is the text (see §8).

Files:

```
src/lit-text/index.tsx              component, measurement, lifecycle
src/lit-text/split.tsx              the React tree walk (§4); no hooks, no DOM
src/lit-text/words.ts               tokens (pure)
src/lit-text/progress.ts            progress (pure, §6)
src/lit-text/lit-text.css
src/lit-text/words.node.test.ts
src/lit-text/progress.node.test.ts
src/lit-text/lit-text.ssr.test.tsx
src/lit-text/lit-text.dom.test.tsx
```

## 4. Splitting (`words.ts` and `split.tsx`)

`words.ts` (pure, no React):

```ts
/** Splits text into alternating runs: words and the whitespace between them, nothing lost. */
export function tokens(text: string): string[] {
  return text.split(/(\s+)/).filter((t) => t.length > 0);
}

/** True for a whitespace run. */
export const isSpace = (t: string): boolean => /^\s+$/.test(t);
```

`split.tsx` (React tree walk, used in render; deterministic):

```tsx
import { Children, Fragment, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { isSpace, tokens } from "./words";

interface Counter {
  n: number;
}

const word = (content: ReactNode, counter: Counter, key: string): ReactElement => (
  <span key={key} className="anwyn-lit-w" style={{ "--anwyn-lit-i": counter.n++ } as CSSProperties}>
    {content}
  </span>
);

/** Wraps every word of `node` in a span with its index, keeping elements and whitespace. */
export function split(node: ReactNode, counter: Counter): ReactNode {
  return Children.map(node, (child, index) => splitOne(child, counter, String(index)));
}

function splitOne(child: ReactNode, counter: Counter, key: string): ReactNode {
  if (typeof child === "string" || typeof child === "number") {
    const parts = tokens(String(child));
    return parts.map((t, j) => (isSpace(t) ? t : word(t, counter, `${key}.${j}`)));
  }
  if (!isValidElement<{ children?: ReactNode; dangerouslySetInnerHTML?: unknown }>(child)) return child; // null, boolean
  if (child.type === Fragment) return <Fragment key={child.key ?? key}>{split(child.props.children, counter)}</Fragment>;
  if (typeof child.type === "string") {
    if (child.type === "br" || child.type === "wbr") return child; // line breaks: no word
    if (child.props.dangerouslySetInnerHTML !== undefined || child.props.children === undefined) {
      return word(child, counter, key); // an <img>, an <svg> icon, raw HTML: lights as one word
    }
    return cloneElement(child, undefined, split(child.props.children, counter));
  }
  // A component: we can't see inside what it renders, so it lights as one word.
  return word(child, counter, key);
}
```

- `Children.map` flattens arrays returned by the callback and gives stable keys.
- In the component: `const counter = { n: 0 }; const content = split(children, counter); const n = counter.n;` in render (a fresh local each render; deterministic).
- Languages written without spaces light phrase by phrase (whatever lies between whitespace). Say so in the docs. (No `Intl.Segmenter`: server and browser ICU versions could split differently and break hydration.)

## 5. Stylesheet (`lit-text.css`, complete)

```css
/*
 * Anwyn · Lit text. Words light in reading order as the text scrolls past.
 * One variable drives it: --anwyn-lit-p on the root (0..1). Each word's opacity is a ramp of
 * `spread` words travelling across the N words as p goes from 0 to 1.
 */
@import "../internal/theme.css";

:where(.anwyn-lit) {
  --anwyn-lit-dim: 0.16;
  @variant anwyn-dark {
    --anwyn-lit-dim: 0.22;
  }
}

.anwyn-lit {
  --anwyn-lit-p: 0;
}

/* Only when scripts run: without JS the text is simply shown. */
@media (scripting: enabled) {
  .anwyn-lit-w {
    opacity: clamp(
      var(--anwyn-lit-dim),
      calc((var(--anwyn-lit-p) * (var(--anwyn-lit-n) + var(--anwyn-lit-spread)) - var(--anwyn-lit-i)) / var(--anwyn-lit-spread)),
      1
    );
    transition: opacity 120ms linear;
  }
}

.anwyn-lit:is([data-anwyn-state="done"], [data-anwyn-state="still"]) .anwyn-lit-w {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .anwyn-lit-w {
    opacity: 1;
    transition: none;
  }
}
```

The ramp: word i's light is `(p × (N + spread) − i) / spread`, clamped between the dim level and 1. At p = 0 every word is dim; at p = 1 the last word (i = N − 1) is at `(N + spread − N + 1) / spread > 1`, fully lit. In between, about `spread` words are part-lit. The 120ms transition only smooths scroll jumps (mouse wheels move in steps); it is not an animation of its own.

Variables (docs table):

| Variable | Light | Dark | Sets |
|---|---|---|---|
| `--anwyn-lit-dim` | `0.16` | `0.22` | opacity of words not yet lit |

The text's colour, font and size are the element's own: style it as you'd style any paragraph. (Dark is slightly higher because light text on dark at low opacity disappears faster.)

## 6. Progress (`progress.ts`, pure)

```ts
/**
 * How far through lighting the text is (0..1), from its box and the viewport.
 * 0 when its top is at `start` of the viewport; 1 when its bottom reaches `end`.
 */
export function progress(top: number, height: number, vh: number, start: number, end: number): number {
  const p = (start * vh - top) / ((start - end) * vh + height);
  return p < 0 ? 0 : p > 1 ? 1 : p;
}
```

So the lit edge moves through the text at the speed its lines cross the band between `start` and `end`: a long paragraph takes proportionally longer, and every word is lit by the time the bottom line has reached `end`.

## 7. Lifecycle (`index.tsx`)

- `still = useReducedMotion()`.
- Render: the `as` tag with `className={cx("anwyn-lit", className)}`, `data-anwyn-theme={theme}`, `data-anwyn-state={state}`, style `{ "--anwyn-lit-n": n, "--anwyn-lit-spread": spread, ...style }`, `ref` merged with the internal ref (`useMergedRefs`), `...rest`, children = `split(children, counter)`.
- Effect, dependencies `[still, start, end, once, n]`:
  - `still` → state `still`; nothing else (no observers, no subscriptions).
  - Otherwise `observeInView(el, onView, { rootMargin: "25% 0px" })`. In view: `unsubscribe = subscribeScrollFrame(measure, apply)` (the two-phase form, FOUNDATION §1.10: every instance reads its rectangle before any instance writes its variable). Out of view: unsubscribe, then settle: if the element is above the viewport (`rect.bottom < 0`) set p = 1, else p = 0 (so a fast fling never leaves it half-lit offscreen).
  - `measure()`: `rect = el.getBoundingClientRect()`, `nextP = progress(rect.top, rect.height, window.innerHeight, start, end)`. Reads only.
  - `apply()`: if `|nextP − lastP| < 0.0005` return. Write `el.style.setProperty("--anwyn-lit-p", nextP.toFixed(4))` and set `lastP = nextP` (one string per changed frame: **exception to CONVENTIONS §11.5**, a CSS variable needs a string). First write sets state `live`. Writes only.
  - `once`: when p reaches 1, set state `done`, unsubscribe and stop observing for good (until `once` or the text changes).
  - Cleanup: unsubscribe, stop observing, remove the inline `--anwyn-lit-p`.
- Several instances share the one scroll listener (`subscribeScrollFrame`); each costs one rect read per scroll frame only while within 25% of the viewport.

## 8. Screen readers

The text is one ordinary element with its words in spans: read as written, links and emphasis included. The real text stays in the DOM and is the only copy. No `aria-label` (the lab sketch put one on a `<p>`; several screen readers ignore `aria-label` on non-interactive elements such as `<p>`, so it can't be relied on, and CONVENTIONS §5.4 forbids it), no `role`, no `aria-hidden` anywhere inside, no hidden duplicates (which would double focusable links). Opacity never hides anything from assistive tech. Note for the docs: some screen readers on iOS may pause between words when moving by line inside heavily split text; there is no ARIA fix for that that doesn't break links, so keep LitText to headlines and short passages.

## 9. Keyboard and touch

Nothing to operate: it follows the scroll, however the page is scrolled. Links inside are ordinary links. `touch-action` untouched.

## 10. Reduced motion (designed still state)

The text simply appears fully lit, as normal text with its own colour. Nothing is tied to the scroll. (The CSS media query does this before JS runs too.)

## 11. Performance budget

- Off screen: zero work. Near the viewport: one rect read and at most one CSS-variable write per scroll frame per instance.
- Style recalculation touches the instance's word spans (inherited variable): under 1ms for 500 words.
- No timers, no rAF of its own (the shared scroll frame provides it).

## 12. Edge cases

- Empty or whitespace-only children → `n = 0`; nothing to light; no observers (skip the effect when `n === 0`).
- Text taller than the viewport → the formula still runs from 0 to 1 across the whole scroll of it.
- Text already above the viewport at load → the first update gives p = 1 (lit).
- Children change → new split, `n` changes, the effect restarts and measures at once.
- Nested `LitText` inside `LitText` → the inner one is a component, so it lights as one word of the outer one and runs its own words inside. Allowed, not recommended.
- Page inside a scroll container (not the window) → `subscribeScrollFrame` listens to scroll in capture, so container scrolling also updates; progress still uses the window's height (document: it assumes the viewport is the scroller's visible area).
- StrictMode → effect twice; second run measures again.

## 13. Docs page (`apps/docs/app/lit-text/page.tsx`)

- Header "Lit text"; lead: "Text that lights up word by word as it scrolls past, and dims again when you scroll back. Your text, your styles, links and all."
- Hero, after a short spacer (`min-h-[30vh]`) so it starts below the fold on most screens:
  ```tsx
  <LitText as="h2" className="mt-10 text-[clamp(1.8rem,4.6vw,3rem)] font-medium leading-[1.12] tracking-tight">
    The difference between something good and something great is attention to detail.
  </LitText>
  ```
  plus `import "anwyn/lit-text.css"`. Follow it with `min-h-[40vh]` of space so it can be scrolled fully through.
- Blueprint caption: "One number, p, runs from 0 to 1 as the text crosses the band between start and end. Each word's light is a short ramp of `spread` words travelling through the text."
- What it does: the band (start/end), the ramp, why it's tied to the scroll and not timed.
- Usage: basic; with a link and emphasis inside (rendered live: `I make <em>small, careful</em> things for the web. <a href="/">See the work.</a>`); `once`; a wider band (`start={0.95} end={0.2}`); several instances in a row (three short lines, each its own LitText, rendered live).
- Props table, variables table, accessibility (§8, including the iOS note), reduced motion (§10), notes: "Languages written without spaces light phrase by phrase." and "Components inside light as one word."

## 14. Tests

`words.node.test.ts`: `tokens("a  b\nc")` = `["a", "  ", "b", "\n", "c"]`; `tokens(" lead")` keeps the leading space; joining tokens gives the original string for 20 random strings (seeded).

`progress.node.test.ts`: vh 1000, start 0.85, end 0.45, height 200: top 850 → 0; top 250 (bottom at 450) → 1; top 550 → 0.5; clamps outside.

`lit-text.ssr.test.tsx`:
- "The difference between" → three `anwyn-lit-w` spans with `--anwyn-lit-i` 0, 1, 2 and two spaces between; `--anwyn-lit-n:3`; `<p` by default, `<h2` with `as="h2"`.
- `<>Hello <a href="/x">big <em>world</em></a><br/>again</>` → words Hello, big, world, again with indices 0..3, the `<a href>` and `<em>` preserved, `<br>` present and unindexed.
- A component child (`function Icon() { return <svg /> }`) → wrapped as one word.
- Identical output twice; `data-anwyn-state="idle"`.
- No `aria-label`, `aria-hidden` or `role` anywhere in the output, and the root's text (tags stripped) equals the children's text exactly, whitespace included.

`lit-text.dom.test.tsx`:
- Passthrough (`className`, `style` merged after the variables, rest, `ref` to the element).
- Stub `getBoundingClientRect` (top 550, height 200) and `innerHeight` 1000; `intersect(el, true)`; `frames.run(1)`: `--anwyn-lit-p` = "0.5000", state `live`. Change top to 250, dispatch `scroll`, run a frame: "1.0000".
- `once`: after reaching 1, state `done`; moving top back to 850 and scrolling leaves it `done`, no further writes.
- Out of view with `rect.bottom < 0` → p "1.0000"; below → "0.0000".
- Reduced motion → state `still`, no scroll subscription (`frames.pending()` 0 after a scroll event).
- Two instances update independently from one scroll event.
- Unmount → `assertClean()`; StrictMode.

`test/browser/lit-text.browser.test.ts`:
- Mount default below a 120vh spacer with 120vh after. Scroll so the text's top is at 85% of the viewport: first word opacity ≈ dim (0.16 ± 0.02). Scroll until its bottom is at 45%: last word opacity 1 (after 200ms for the transition). Scroll back: first word dim again.
- Mid-way: at least one word with opacity strictly between dim and 1 (the ramp).
- Reduced motion: every word opacity 1.
- Dark: computed `--anwyn-lit-dim` = 0.22.
- `framesDuring(1000)` with no scrolling = 0.
- No console errors.

## 15. Acceptance checklist

- [ ] Words light in reading order, tied exactly to the scroll, with a soft ramp of about `spread` words; scrolling back dims them in reverse.
- [ ] Any text: plain, with links, emphasis, line breaks, inside headings or quotes; layout, wrapping and copy-paste identical to the unsplit text.
- [ ] Several on one page, each independent; offscreen ones cost nothing.
- [ ] Without JS and under reduced motion the text is fully lit.
- [ ] Screen readers read it as normal text; links work and are focusable once.
- [ ] Dim level calm in both schemes (the dim words are clearly there, just quiet).
- [ ] Tests pass; no `any`; no colour literals in TSX.
