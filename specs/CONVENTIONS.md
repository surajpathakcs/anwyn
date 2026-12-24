# Anwyn conventions

The binding code standard for every Anwyn component, now and later. If a spec and this file disagree, the spec wins for that component only, and the spec must say so out loud ("Exception to CONVENTIONS §x: ...").

Words used below: **MUST** is required and checked in review. **SHOULD** is expected; deviating needs a one-line comment in the code saying why. **Piece** means one component entry (one import path), which may export more than one component (the holo card exports three).

---

## 1. What a piece is

1. Every piece is **standalone**. A visitor installs `anwyn` and imports any single entry (`anwyn/dust`) without the others. There are no shared contexts, providers, global registries, cross-piece features or "works better together" behaviour. Shared code is allowed only as small private helpers in `src/internal/` (see FOUNDATION.md), never exported from the package and never holding state that links two pieces.
2. Every piece takes the user's own content: images, text, children, data. It bakes none in. No default photos, no default copy beyond short accessibility labels (which are props), no sample data. A piece with no content renders an empty but valid root and does not throw.
3. A piece is a small living object: real materials, gentle machines. Calm, photographic, tactile, a neutral palette with at most one natural accent. Nothing bounces for attention, nothing glows for no reason, no rainbow defaults on new pieces.
4. Zero runtime dependencies. `react` and `react-dom` (>= 19) are the only peer dependencies. No `clsx`, no animation library, no three.js. Anything needed is written in `src/internal/` or in the piece.

## 2. Files and folders

```
packages/anwyn/src/<name>/
  index.ts             "use client", then re-exports of the public components and types. No logic.
  <name>.tsx           the component: props in, markup out, hooks that start and stop the engine
  types.ts             the public props and types, with their JSDoc
  <part>.tsx           a further component, when the piece has one (held-card.tsx, drawing.tsx)
  use-<job>.ts         a hook, when one job needs several refs and effects (use-visibility.ts)
  engine.ts            the running thing: DOM or canvas, input, loop. No React. create...() returns a handle with dispose()
  <logic>.ts           pure logic with no React and no DOM (physics.ts, astronomy.ts, words.ts, ...)
  <name>.css           the stylesheet (optional; a canvas-only piece may have none)
  colours.ts           ONLY if the piece needs colour constants in TypeScript (see §6.5)
  <name>.dom.test.tsx  jsdom tests (behaviour, a11y, cleanup)
  <name>.ssr.test.tsx  server render tests (no DOM present)
  <logic>.node.test.ts tests of the pure logic
```

- **Dependencies point one way:** component -> hooks -> engine -> pure logic. An engine never imports React; logic never imports an engine.
- A small piece (under ~150 lines in all) may keep its types and component in one file. Never add a file that only forwards to another, except `index.ts`.
- Name a file for what it holds, never `utils`, `helpers` or `misc`.
- `<name>` is kebab-case and is the import path: `anwyn/<name>` and `anwyn/<name>.css`.
- Split a file when it passes ~400 lines or when a part can be tested without React. Pure logic always lives in its own `.ts` file with no `window`, `document` or React import, so it runs in plain Node tests.
- A piece imports only from its own folder and from `../internal/*`. Never from another piece's folder.
- No default exports in new pieces (the reading line keeps its existing default export for compatibility).

## 3. Naming

| Thing | Rule | Example |
|---|---|---|
| Component | PascalCase noun, the piece's name | `Dust`, `LitText` |
| Props type | `<Component>Props`, exported | `DustProps` |
| Other exported types | Prefixed with the component name | `SundialMoment`, `DevelopPhoto` |
| CSS root class | `anwyn-<short>` | `anwyn-dust` |
| CSS part classes | `anwyn-<short>-<part>` | `anwyn-dust-hit` |
| CSS variables | `--anwyn-<short>-<name>` | `--anwyn-pond-tint` |
| Keyframes | `anwyn-<short>-<name>` | `anwyn-lit-fade` |
| Data attributes | `data-anwyn-<name>` | `data-anwyn-state`, `data-anwyn-theme` |
| Boolean props | Plain adjective or noun, default `false` unless stated | `ambient`, `once` |
| Event props | `on<Event>` | `onScatter`, `onOpenChange` |
| Label props (a11y strings) | `<thing>Label` or a `labels` object | `scatterLabel` |

`<short>`: existing pieces keep `rl` (reading line), `hc`/`hh` (holo card/hand). New pieces use the full name when it is eight letters or fewer (`dust`, `develop`, `pond`, `letter`, `sundial`) and a short token otherwise (`lit` for Lit text). One named exception: Anatomy uses `an` (its drawing is made of many small parts that each carry a class, and the owner asked for `--anwyn-an-*`).

Prop names say what they do in plain words: `touch`, `theme`, `ambient`, not `enableFX`, `variant`, `mode2`.

## 4. Public API rules

1. **Content is passed in.** Images as `src` + required `alt` (TypeScript makes `alt` required whenever `src` is present; decorative use is `alt=""`, explicitly). Text as `children`. Collections as a typed array prop (`photos: DevelopPhoto[]`).
2. **Root passthrough.** Every component's props extend the root element's props:
   ```ts
   export interface DustProps extends Omit<ComponentPropsWithRef<"div">, "children" | /* any names we redefine */> { ... }
   ```
   The component spreads `...rest` onto its root, merges `className` with `cx("anwyn-<short>", className)`, merges `style` **after** its own inline style (user wins), and merges the user's `ref` with any internal ref using `useMergedRefs` from `internal/ref.ts`. React 19 passes `ref` as a normal prop; never use `forwardRef`.
3. **Event handler merging.** If the component handles an event the user may also pass (for example `onPointerMove` on the root), call the user's handler first; if it called `event.preventDefault()`, skip the component's own handling.
4. **Defaults** are written in the destructuring (`cell = 6`) and repeated word for word in the JSDoc (`Default 6.`). Numbers carry units in the JSDoc ("in CSS pixels", "in milliseconds", "0 to 1").
5. **Validation.** Numeric props are clamped to their documented range silently. Malformed values that cannot be clamped (an invalid colour, an unknown time zone) fall back to the default and call `warnOnce` (dev only). Components never throw on bad props.
6. **`theme`.** Every piece that has scheme-dependent colours takes `theme?: "auto" | "light" | "dark"` (default `"auto"`) and renders it as `data-anwyn-theme` on its root (see §6). Pieces whose colours all derive from `currentColor`, or which are physical objects that look the same in both schemes, omit the prop and say so in their docs.
7. **`touch`.** Every piece with a pointer gesture that could compete with page scrolling takes `touch?: "scroll" | "<verb>"`, default `"scroll"` (see §10).
8. **No render props for styling, no `variant` enums for looks.** Looks are CSS variables. Behaviour is props.
9. **Controlled where it matters.** If a piece has an open/closed or similar state that an app may want to drive, offer `open` / `defaultOpen` / `onOpenChange` (the React convention). Otherwise do not.
10. **JSDoc** on every exported component, every prop and every exported type. First sentence says what it is in plain words. No marketing words.

## 5. Accessibility

1. **Every piece has a name or is hidden.** Decorative pieces (the rose) set `aria-hidden` on the root. Pieces that show user content keep the content's own semantics (real `<img alt>`, real text) in the accessibility tree.
2. **Canvas never carries meaning alone.** A canvas is always `aria-hidden="true"`. The meaning lives in real DOM next to it: a real `<img alt>` (kept in the tree with `opacity: 0` when the canvas covers it; never `visibility: hidden` or `display: none`, which remove it from the tree), or visually hidden text.
3. **Every pointer action has a keyboard path.** A focusable control (`<button>` preferred) with a visible focus ring (`:focus-visible`, 2px solid, offset 3–4px, colour `--anwyn-<short>-ring`, default `currentColor`). Keyboard shortcuts are listed in the piece's docs and in a visually hidden description (`aria-describedby`) when they are not standard for the role.
4. **Roles.** Use native elements first (`button`, `figure`, `figcaption`, `img`). ARIA roles only when no native element fits (the sundial's `role="slider"`). Never put `aria-label` on a non-interactive generic element expecting it to be read.
5. **Live regions** only for state changes the user caused and cannot see otherwise (a photo picked up via keyboard). One `aria-live="polite"` region per instance, visually hidden, text replaced (not appended).
6. **Visually hidden** text uses the `srOnly` style object from `internal/sr-only.ts`, so it works without the stylesheet.
7. **Focus is never lost.** If an element holding focus is about to be hidden or moved, move focus first to a sensible visible element.
8. Contrast: any text a piece draws itself (labels, captions) meets 4.5:1 against its own default background in both schemes.

## 6. Theming and colour

1. **Colours live in CSS variables.** Every colour a piece uses is a `--anwyn-<short>-*` variable with a documented light and dark default, declared in the piece's stylesheet. Canvas and WebGL pieces read their colours from those same variables at runtime with `readCssColours` (internal/colour.ts), so CSS is the single source of truth for every piece.
2. **Defaults have zero specificity.** Declare variable defaults inside `:where(.anwyn-<short>) { ... }` so a user's single class (or inline style) always wins, whichever stylesheet loads last. 
   **What a `className` should change goes in `@layer base`:** on the root, that's `display`, `position`, size, padding, margin, border, radius, background, colour, font and shadow. Tailwind's utilities then win, whichever stylesheet loads first. Everything inside the root, and what the piece can't work without, stays out of the layer: a page's own `* { padding: 0 }` beats anything in one. `test/browser/restyle.browser.test.ts` holds each root to this, and lists the exceptions.
3. **Dark values** use the shared variant from `src/internal/theme.css`:
   ```css
   @import "../internal/theme.css";

   :where(.anwyn-pond) {
     --anwyn-pond-glint: #fffdf6;
     @variant anwyn-dark {
       --anwyn-pond-glint: #e6f0ec;
     }
   }
   ```
   `anwyn-dark` applies when `data-anwyn-theme="dark"`. On `"auto"` it follows the site's own switch, a `dark` or `light` class or `data-theme` on an ancestor, and without one the system. It compiles to flat rules (checked: Tailwind 4.3 expands it and `--minify` flattens the nesting). The root always renders `data-anwyn-theme={theme}` so the server HTML is already correct: no flash, no JS needed for CSS-drawn pieces.
4. **`theme` wins over everything around it.** On `"auto"` a piece follows the site: `theme.css` in the stylesheet and `useColorScheme` (internal/media.ts) in code hold the same rule. Change them together, and never look for `.dark` anywhere else.
5. **No hard-coded colours outside documented defaults.** No hex, `rgb()`, `hsl()` or named colours in `.tsx` files. Exceptions: `colours.ts` files whose constants are exported or documented as defaults (the rose palette), and the literal `"transparent"`. Enforced by lint (FOUNDATION §3).
6. **`color-mix()` in variable defaults** gets a solid-colour fallback from Tailwind for old browsers. Where that fallback would be wrong (mixing with `transparent`), write an explicit `rgb(r g b / a)` default instead.
7. **Re-reading colours.** Canvas pieces re-read colours when the resolved scheme changes (`useColorScheme(theme)` is an effect dependency) and on mount. Changing a variable at runtime by other means is documented as "takes effect on the next theme change or remount".

## 7. SSR and hydration

1. **No browser globals at module scope.** No `window`, `document`, `matchMedia`, `navigator`, `devicePixelRatio`, `performance` at the top level of any module. Module top level holds only constants and pure functions.
2. **Deterministic render.** Render functions never call `Date.now()`, `new Date()`, `Math.random()`, `crypto.*`, `performance.now()`, or read layout. (Next 16 with Cache Components fails the build if a client component reads the time or randomness during render.) Randomness comes from `mulberry32(seed)` seeded by props and indices; time is read in effects and handlers only.
3. **First client render equals the server render.** Anything that depends on the browser (reduced motion, colour scheme, size, the current time) is read through `useSyncExternalStore` with a server snapshot, or in an effect after mount. Server snapshots: reduced motion `false`, scheme `"light"`, sizes unknown.
4. **Server HTML is useful.** It shows the content in a sensible still form (the image, the text, the open letter if JS never runs). Pieces that look different before JS arms them use `@media (scripting: none)` to show the no-JS form, never a blank box.
5. **Ids** come from `useDomId(prefix)` (internal/dom-id.ts), never hard-coded (`id="stone"` in an SVG breaks with two instances).
6. **No module-level mutable state** that holds per-instance data. Allowed only in `src/internal/`: lazily created singletons for global browser resources (one shared scroll listener), created on first subscribe, released on last unsubscribe, never touched on the server; and dev-only warn-once bookkeeping.

## 8. Reduced motion

1. Every piece has a **designed still state** for `prefers-reduced-motion: reduce`. Not "the animation is skipped": a composed frame that shows what the piece is. Each spec defines it (Dust: the picture as a still mosaic; Pond: one frozen ring of ripples; Letter: open and creased; Lit text: fully lit).
2. Read it with `useReducedMotion()` so the piece follows the setting live; switching it on mid-animation lands on the still state within one frame.
3. In the still state: no `requestAnimationFrame` loop, no timers except ones that change information (the sundial's clock), no autonomous movement, no momentum. Direct manipulation that the user drives (dragging a photo) still works, without inertia or easing longer than 100ms.
4. CSS transitions and keyframes are switched off under `@media (prefers-reduced-motion: reduce)` in the stylesheet as well, so CSS-only motion stops even before hydration.

## 9. Keyboard and screen readers (checklist per piece)

- Tab reaches every interactive part in visual order; nothing focusable is invisible.
- Enter and Space activate buttons; Escape cancels any in-progress manipulation and restores the previous state.
- Arrow keys only act on something the user has explicitly engaged (a focused slider, a picked-up photo). Never hijack arrows on an unengaged element: they scroll the page.
- Screen reader output for each state is written down in the spec, word for word, and tested where jsdom can see it (names, roles, values, live region text).

## 10. Touch

1. **Never trap page scroll by default.** Default `touch-action` on any element a thumb may land on while scrolling is `pan-y` (or `auto` if the piece has no gesture). `touch-action: none` only behind an explicit opt-in prop value (`touch="turn"`, `touch="drag"`), documented with when to use it.
2. With `pan-y`, horizontal drags and taps reach the piece; vertical swipes scroll. Handle `pointercancel` everywhere a gesture can be in progress (the browser cancels when it takes the swipe).
3. Long-press gestures (Develop) hold 350ms with less than 8px movement, then call `preventDefault()` on `touchmove` through a non-passive listener for the rest of that touch only.
4. Hover-only effects have a touch equivalent or are purely decorative.
5. No `user-select: none` on text the user may want to copy; only on handles and drag surfaces.

## 11. Performance

1. **Animate only while something moves.** Every loop uses `createLoop` (internal/loop.ts): the step function returns `true` while anything is moving; the loop sleeps when it returns `false` and is woken by input.
2. **Pause offscreen and hidden.** Loops stop when the root is out of view (IntersectionObserver, `rootMargin: "100px"`) and when `document.hidden`. `createLoop` does both.
3. **Fixed timestep for simulations.** Physics and wave equations step at 60 Hz with an accumulator (`createFixedStep`), at most 4 steps per frame, so they behave the same on 60, 120 and 144 Hz screens. Tuned constants in specs are per 1/60 s step unless stated in per-second units.
4. **Device pixel ratio** is capped at 2. A canvas's backing store is also capped at 4,000,000 device pixels; above that the DPR is lowered to fit. DPR changes (window dragged to another screen) are detected (`observeCanvasSize`).
5. **No per-frame allocations.** No `new`, array/object literals, closures, `.map`, `.slice`, template strings or `getBoundingClientRect()` inside a frame unless the spec says so. Use preallocated typed arrays (`Float32Array`, `Uint32Array`, `Uint8ClampedArray`). Cache rectangles; refresh them on resize, scroll (via the shared scroll frame) and pointer entry.
6. **Batch DOM writes** in one place per frame; read layout before writing; never interleave.
7. **Budgets** (on a mid-range laptop, Chrome, 1x CPU): a piece's frame work stays under 4ms at its default size and under 8ms at 1200px wide; idle cost is zero (no rAF, no timers firing faster than 1/s). Each spec states its own.
8. **Cleanup everything.** Every listener, observer, rAF, timeout, interval, AbortController, WebGL resource and object URL created by a piece is released when it unmounts or when the effect re-runs. StrictMode mounts effects twice: the second mount must work exactly like the first.
9. **Global listeners** (window `pointermove`, etc.) are attached only while the piece is visible and needs them.

## 12. TypeScript and lint

1. `strict: true`, plus `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`. `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` stay off on purpose: the first turns every typed-array read in a hot loop into `number | undefined`, the second fights React's prop types. See FOUNDATION §3 for the exact tsconfig.
2. No `any`. No `as unknown as`. Type assertions only for DOM queries the code just created and for CSS custom properties in style objects (`as CSSProperties`).
3. No `@ts-ignore`, no `@ts-nocheck`. `@ts-expect-error` only with a description of at least 10 characters.
4. No `eslint-disable` without a description (`-- reason`); unused disables are errors. Target: zero disables in the package.
5. Non-null assertions (`!`) are banned except right after a check the compiler cannot see (comment why).

## 13. Errors and edge cases

Every piece handles, and its spec lists:

- **Image load failure** (404, decode error): the piece shows its fallback (the alt text through the native `<img>` behaviour, inside a neutral box at the given or default aspect ratio), sets `data-anwyn-state="error"`, does not throw, does not loop.
- **Cross-origin images without CORS** where pixels are needed: the piece shows the plain image (`data-anwyn-state="fallback"`) and warns once in dev with the fix ("serve the image with CORS and pass `crossOrigin=\"anonymous\"`").
- **Zero-size container** (display: none parent, collapsed flex item): no canvas allocation, no loop; resumes when size appears.
- **Resize** at any time, including mid-animation: geometry recomputed, state preserved where it makes sense (spec says which).
- **No 2D/WebGL context** (jsdom, blocked GPU, context lost): still state from the DOM, no throw. WebGL pieces handle `webglcontextlost` / `webglcontextrestored`.
- **StrictMode double effects** and fast remounts.
- **Props changing** while running (new `src`, new data length): the piece restarts cleanly.
- **Many instances** on one page: no shared state, ids unique, total cost proportional to visible instances only.

## 14. Lifecycle state attribute

Pieces with a lifecycle expose it on the root as `data-anwyn-state`, one of the words listed in the piece's spec (for example `loading | ready | still | fallback | error`). It is public API: users may style against it, tests read it.

## 15. Testing (required per piece)

Every piece ships with:

1. **`<logic>.node.test.ts`**: the pure logic (physics steps, astronomy, word splitting, layout) with exact numbers.
2. **`<name>.ssr.test.tsx`**: `renderToString` with no DOM globals: renders without throwing, output contains the content (alt text, children text), contains `data-anwyn-theme`, and two renders give identical HTML.
3. **`<name>.dom.test.tsx`** (jsdom, stubs from `test/stubs.ts`):
   - renders with required props only; root gets `className`, `style`, rest props and `ref`;
   - accessibility: names and roles as written in the spec (`getByRole`);
   - keyboard paths do what the spec says;
   - reduced motion (`setMedia`) gives `data-anwyn-state="still"` (or the spec's equivalent) and schedules no frames;
   - unmount leaves zero pending frames, timers, listeners and observers (`stubs.assertClean()`);
   - StrictMode render works;
   - no 2D/WebGL context (the jsdom default) does not throw.
4. **Browser smoke** (`test/browser/<name>.browser.test.ts`, real Chrome via playwright-core against the built `dist/`): no console errors; draws something; sleeps when idle; stops offscreen; stops after unmount; reduced-motion still state; dark scheme picks the dark defaults; the main interaction works.

## 16. Docs page template

Each piece has `apps/docs/app/<name>/page.tsx`, built only from the shared parts in `apps/docs/components/doc`, in this order:

1. **Header** (`<DocHeader>`): eyebrow "Component", the name, one or two plain sentences of what it is and what to try.
2. **Hero demo**: the piece with real sample content, centred, generous space. Sample assets live in `apps/docs/public/samples/` and are named in the spec.
3. **Blueprint**: `<Blueprint slug="<name>">caption</Blueprint>`, the piece's technical drawing (see `blueprints.md`), with a two-line caption explaining it. (Not to be confused with the Anatomy piece, `anwyn/anatomy`, which is a library component.)
   **Playground**: the piece with live controls, in `app/<name>/playground.tsx`. It replaces the hero demo, except for a piece whose hero needs the page around it (scrolling, a whole hand of cards), where it follows the Blueprint.
4. **What it does**: two to four short paragraphs, plain language.
5. **Install**: `npm i anwyn`, plus the CSS import line if any.
6. **Usage**: the smallest working snippet, then one snippet per notable option.
7. **Props**: `<PropsTable>` with columns Prop, Type, Default, What it does.
8. **Styling**: `<VarsTable>` with columns Variable, Light, Dark, What it sets; then a note on sizing.
9. **Accessibility**: what screen readers get, keyboard table, touch behaviour.
10. **Reduced motion**: one paragraph describing the still state.
11. **Notes** (only if needed): CORS, performance, limitations.
12. **Photo credits** (only if the page shows sample photos): `<PhotoCredits files={[...]} />` from `@/components/doc`, listing every sample file the page shows (FOUNDATION §6.3a).

Writing style: short sentences, plain words, no exclamation marks, no "simply", no "magic", no emoji.

## 17. Review checklist

A reviewer checks every item; any "no" blocks the merge.

- [ ] Standalone: imports only its folder and `internal/`; works as the only import on a page.
- [ ] No baked-in content; empty data renders a valid empty root.
- [ ] Props extend the root element props; `className`, `style`, rest and `ref` reach the root; handlers merge.
- [ ] Every prop and type has JSDoc with defaults and units.
- [ ] `data-anwyn-theme` on the root (if themed); all colours are variables with light and dark defaults under `:where()`; no colour literals in `.tsx`.
- [ ] No browser globals at module scope; no time or randomness in render; SSR test passes; no hydration warning in the browser console.
- [ ] Reduced-motion still state matches the spec and schedules no frames.
- [ ] Keyboard path for every pointer action; focus ring visible in both schemes; screen-reader text as specified.
- [ ] Default `touch-action` does not trap vertical scroll.
- [ ] Loop sleeps when idle, pauses offscreen and when the tab is hidden; DPR capped; no per-frame allocations (read the frame code).
- [ ] Unmount and StrictMode leave nothing running (tests prove it).
- [ ] Edge cases from §13 handled as the spec says.
- [ ] `npm run typecheck`, `lint`, `test`, `build`, `test:browser` all pass; zero `any`, zero `ts-ignore`, zero unexplained disables.
- [ ] Docs page follows §16, including the blueprint drawing; props and variables tables match the code exactly.
- [ ] It looks calm and crafted in both schemes at 360px, 768px and 1280px wide.
