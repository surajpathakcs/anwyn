# Wave 3: brief for one piece each

You own ONE piece. Create only these files, nothing else:

- `packages/anwyn/src/<slug>/**`
- `apps/docs/app/(docs)/<slug>/page.tsx` and `demo.tsx`
- `apps/docs/components/blueprint/<slug>.tsx`, exporting `<Pascal>Blueprint`
- `packages/anwyn/test/browser/<slug>.stage.tsx`, exporting `Stage` (a small app using the piece from `../../dist/<slug>.js`), and `packages/anwyn/test/browser/<slug>.browser.test.ts`

Everything shared (package exports, slugs, search words, blueprint index, harness, README) is already wired for you; the harness mounts your Stage under the name `<slug>`. If you need a change in a shared file, say so in your report instead of making it.

## Read first, and only this
1. `specs/CONVENTIONS.md` sections 2 to 11 (skim).
2. The model to match in code, tests and tone of comments: all of `packages/anwyn/src/tabs/`, then `apps/docs/app/(docs)/tabs/page.tsx` and `demo.tsx`, `apps/docs/components/blueprint/dialog.tsx`, `packages/anwyn/test/browser/tabs-counter.browser.test.ts`.
3. The files in `packages/anwyn/src/internal/` your spec names. Reuse them; never copy them.

## The bar
- Calm, tactile, expensive. One idea per piece, done perfectly. Neutral palette from Tabs (colour #262421 / #eae7df, ink #fbfaf6 / #1b1a17, quiet #6a665e / #a19d94, bed rgb(38 36 33 / 0.065) / rgb(234 231 223 / 0.09)); one natural accent at most: #a8452f for errors (dark #e08a72), #3f6b4f for success (dark #8fbf9c).
- Everything in em so font size scales it; inner radius = outer radius minus padding; optical alignment; tabular numerals; `text-wrap: balance` on headings.
- Motion is interruptible: CSS transitions (or WAAPI from the current value), never keyframes for state. Things leave faster than they arrive. Springy only when a finger let go. `cubic-bezier(0.2, 0.9, 0.2, 1)` is the house curve.
- What a className should be able to change goes in `@layer base`, variables in `:where()` there or outside as Tabs does. An element laid over content must have `pointer-events: none`.
- Designed reduced-motion and forced-colors states. 44px touch targets under `(pointer: coarse)`. Works in RTL (logical properties).
- Code: small files with one job, pure logic apart with node tests, strict TypeScript, no `any`, no needless comments: a comment says why. Plain short words in comments and docs, no marketing. No emoji.
- Docs colours are only `foreground background muted rule code`. Photos: `/samples/p10|p15|p28|p29|p1015|p1018|p1039|p1043|p1050.jpg` with `<PhotoCredits files={[...]} />`. The demo is a real little scene from the docs' world (a small guest house on Skye, its rooms, guests, photos), not "Item 1".
- Browser test: three or so real-mouse and real-keyboard tests, hovering before clicking.

## Check, then stop
Run together, once, then fix and rerun only what failed:
`npx prettier --write <your files>`; from packages/anwyn `npx eslint src/<slug> test/browser/<slug>*`; `npx tsc --noEmit | grep <slug>`; your own tests with the commands in packages/anwyn/package.json limited to your files.
Do NOT build, start servers, open a browser, run other tests, use git, or start agents: the lead does that. Report in under 120 words: exported names, anything you left out or doubt, any shared change you need.

---

## input: `Input`, `CodeInput`
A text field whose label lives inside it and rises out of the way, and that answers you.
- `Input` extends native `<input>` props. `label: string` (required), `hint?: ReactNode`, `error?: string | null`, `valid?: boolean`, `icon?: ReactNode`, `labels?: {show, hide}`, `theme`. className/style/ref: className and style go to the root div, ref and the rest to the `<input>`; say so in docs.
- Label floats with `:placeholder-shown`/`:focus` in pure CSS (works with autofill via `:autofill` and before hydration): from text size to 0.75em, transform only.
- Focus: a hairline border thickens to 1.5px by box-shadow, drawn from the point you clicked: the ring is a radial-gradient mask growing from `--anwyn-input-x` (set on pointerdown; centre for keyboard).
- `error`: the message unfolds beneath with `grid-template-rows: 0fr → 1fr` and keeps its words while folding away; the field gives one small sideways nudge (WAAPI, 3px, damped, 320ms) when an error appears or changes. `aria-invalid`, `aria-describedby`, message in a polite live region. `hint` and `error` share one place so nothing jumps.
- `valid`: a tick draws itself at the end (stroke-dashoffset).
- `type="password"`: a show/hide button whose eye closes by moving its lids (path/clip transition), keeping the caret where it was.
- `maxLength` with a hint: a quiet tabular count appears for the last 20%.
- `CodeInput`: `length` (default 6), `value/defaultValue/onValueChange/onComplete`, `label`, `error`, `name`, `theme`. ONE real `<input inputMode="numeric" autoComplete="one-time-code">` stretched over drawn cells, so paste, autofill and screen readers just work. The active cell has a ring that glides between cells; each digit rises in; a paste ripples across at 30ms a cell; an error nudges the lot. Pure `digits.ts` for cleaning input.
- Demo: a booking form (name, email validated on blur, password) and beneath it a code field that accepts 482913 and politely refuses others.

## select: `Select`
A select that opens with the chosen row lying exactly over the button, like macOS, so nothing moves under your eyes.
- `options: SelectOption[]` ({value, label, detail?, icon?, group?, disabled?}), `value/defaultValue/onValueChange`, `label: string`, `placeholder`, `name`, `required`, `disabled`, `theme`. Rest/ref to the button; className on it too.
- Button `role="combobox"` + `aria-haspopup="listbox"`, focus stays on it, `aria-activedescendant`. List in a native `popover="manual"` (top layer), `position: fixed`. A native visually hidden `<select>` with `name` for forms and validation when `name` is given.
- Placement is pure (`place.ts`, node tested): row over button, clamped to the viewport with 8px to spare, list scrolls if taller; width at least the button's. On scroll or resize of the page it closes.
- Reuse `internal/highlight.ts` (`useHighlight`, see how `command-menu/results.tsx` and its css use it) for the gliding highlight. Read `command-menu/` too.
- Opens by unclipping from the button's own rectangle outwards (`clip-path: inset()` + a slight shadow fade, 260ms), closes in 140ms. A tick marks the chosen row. After choosing, the row blinks once (90ms) before closing, as on a Mac.
- Mouse: press, drag to a row, release chooses it (one gesture), as well as click then click. Ignore the release if it is within 250ms and 4px of the press. Touch: tap, tap.
- Keys: Enter/Space/Up/Down open; Up/Down/Home/End/PageUp/PageDown; type-ahead (pure `typeahead.ts`: same letter repeated cycles; 600ms memory; works while closed, choosing directly); Enter/Space/Tab choose; Escape closes and gives nothing up. Disabled rows are skipped.
- Demo: choosing a room (with details and prices), and one with groups and 20+ rows (ferries by harbour).

## skeleton: `Skeleton`
Wrap your real component. While it waits, its own words and pictures are quiet bars in their exact places; when they arrive, each bar becomes the thing it stood for.
- `<Skeleton loading={!guest} label="Loading guest"><GuestCard guest={guest ?? example} /></Skeleton>`. Props: `loading`, `label` (default "Loading"), `children`, `theme`, `delay` ms before bars are shown (default 0). No separate skeleton to draw or keep in step.
- While loading the content is laid out but `inert` and `aria-hidden`, its paint hidden, and an overlay draws one bar per LINE of text (`Range.getClientRects()` over text nodes, merged by line; pure `bars.ts` groups rects, node tested) and one block per img/video/svg/canvas/button/input, taking their computed border radius. Text bars are 0.62 of the line's font size tall, centred on its x-height, fully round. Bars recomputed by ResizeObserver and after `document.fonts.ready`.
- Before hydration and on the server: a CSS-only stand-in (text transparent with a `1lh` striped background, media filled) so it's never blank or readable.
- One light passes over all bars together, slowly (2.4s, same phase everywhere by using `background-attachment`-like maths: offset by each bar's x), very faint.
- Arriving: bars fade while the content resolves beneath (opacity, blur 6px → 0, 4px rise), staggered top to bottom by position, 420ms in all plus at most 240ms of stagger, via a mask or per-block WAAPI; the root's height moves smoothly if the real content is taller. If it arrives under 120ms after mount, no show at all. Loading again reverses it.
- `aria-busy`, polite status with `label` while loading. Remove the overlay when done, no listeners left.
- Demo: a guest card with photo, name, two lines and a button, with a "Load again" button; second demo: a list of four.

## selection: `Selection`
Pick several things: each one picked leaves a small copy that flies to a pile on a toolbar rising from below, with what you can do to them.
- `<Selection items keyOf nameOf label actions selected? defaultSelected? onSelectedChange? thumb? columns?>{(item, picked) => node}</Selection>`; `actions: {id, label, icon?, onSelect: (keys: string[]) => void, danger?}[]`; `countOf?: (n) => string` (default `${n} selected`), `clearLabel`, `theme`.
- Items in a CSS grid of `role="group"` labels; each is a real visually hidden checkbox, so keys and readers just work. A picked tile shrinks to 0.94 with a ring outside it and a tick drawn in its corner; an unpicked one shows an empty ring only on hover/focus or once anything is picked. Click toggles; shift-click selects the range (pure `range.ts`, node tested); Ctrl/Cmd+A inside picks all; Escape clears.
- The toolbar: `position: sticky; bottom: 1rem`, centred in the root, a floating dark pill (colour/ink as Tabs' mark) with: the pile (last three picked, thumbnails 2em with small radius, rotated -6/3/8 degrees, stacked), the count (tabular, digits roll one line up or down), the actions as buttons, a clear cross. It rises when the first is picked and sinks when none is; it is `inert` when down. Its width follows its contents smoothly.
- Picking: a copy of the tile's `thumb` flies from the tile to the pile on an arc (WAAPI, x and y on different curves, 460ms, shrinking to thumbnail size), at most 6 in flight; unpicking slides that card off the pile. Nothing waits for the flight.
- `role="toolbar"` with arrow keys between buttons, count in a polite live region.
- Demo: nine photos of Skye with Share, Album, and Delete (which removes them; the rest close the gap by FLIP inside the demo or the piece).

---

# Second round

Lessons from the first: `margin` belongs in `@layer base` or a class can't set it; a focus moved by script shows a ring after a mouse press, so mark the element `data-anwyn-pointed` on press, clear it on keydown, and drop the outline while it's there (see `src/select/select.css`); set type and size before you measure; reuse `internal/both.ts` for handlers and `internal/throw.ts` for the speed of a finger that lets go. Also read `src/select/select.tsx` as a second model.

## compare: `Compare`
Two pictures under one edge, for before and after.
- `<Compare before={{src, alt}} after={{src, alt}} />`, plus `beforeLabel`, `afterLabel` (small words in the bottom corners that fade as the edge comes near them; none by default), `value/defaultValue` (0 to 100, default 50), `onValueChange`, `label` (default "Compare"), `follow?: boolean` (the edge follows a hovering mouse without pressing; default false), `theme` only if needed. Or `before`/`after` as any ReactNode, so live interfaces can be compared too: a union type, `{src, alt} | ReactNode`.
- One real `<input type="range">` (visually hidden, over nothing) for keys and readers, `aria-valuetext` such as "50% before". Dragging anywhere on the picture moves the edge; it catches up with a press on a critically damped spring and then sticks to the finger. Let go with speed and it glides on, losing speed, and stops softly at the ends.
- The edge: a 1.5px light line with a soft shadow, and a small round glass-like handle (2.75em) with two chevrons that lean apart while held. Cursor `ew-resize`. `touch-action: pan-y`.
- Cut with `clip-path: inset()` on the upper picture from one CSS variable, written by the engine; server HTML is right at `defaultValue`. The first time it comes into view it moves once, 50 to 58 to 42 to 50, to show that it can (skipped if touched, and with reduced motion).
- Demo: one real photo compared with itself treated by CSS filter (a faded, grainy, sepia "1968 print" against today). It must look convincing. Second demo: two live interface cards, light and dark.

## carousel: `Carousel`
Pictures (or anything) on a rail with weight.
- `<Carousel label="Rooms">{children}</Carousel>`: each child is a slide. Props: `size` (CSS length of a slide, default `min(78%, 28rem)`), `gap`, `align?: "start" | "center"` (default "center"), `index/defaultIndex/onIndexChange`, `labels` {previous, next, slide: (n, of) => string}.
- Built on native scrolling with `scroll-snap`, so touch, trackpad, keyboard and no-JS all work; a mouse can also drag it: while dragged snapping is off, on release it is thrown with its speed and settles on the nearest slide with a spring written to `scrollLeft`, then snapping returns without a jump (pure `settle.ts` for the landing slide, node tested).
- Depth: as slides leave the centre their contents move against the rail a little (parallax to 6%) and scale to 0.96, using `animation-timeline: view(inline)` where supported and nothing elsewhere. No JS per frame for that.
- Controls beneath: a row of small marks where the current one is a longer pill, stretching between as you scroll (driven by scroll position), each a button with a 24px hit area; and two round arrow buttons that dim at the ends with a small bump if pressed there. A drag must not click a link inside a slide.
- `role="region"` `aria-roledescription="carousel"`, slides `role="group"` with "2 of 6". Slides out of view are `inert` except the neighbours' visible part (compute with IntersectionObserver at 0.5).
- Demo: six rooms/places with photos, name and one line laid beneath each photo. Second: a narrow rail of small cards aligned to the start.

## progress: `Progress`, `Steps`
- `Progress`: `value?: number` (0 to 100; left out: we don't know yet), `label: string`, `status?: "busy" | "done" | "failed"`, `format?: (value) => string` for the figure at the right, `note?: ReactNode` (such as "3 of 12 photos"), `theme`. Real `role="progressbar"`.
  The bar glides to each value on a spring that never goes back or overshoots, whatever steps arrive (pure `glide.ts`, node tested), with a very faint light on its leading end. Unknown: a short piece breathes along the track; when a value arrives it becomes the bar from where it is, no jump. Done: the bar closes, thins away into a tick drawn at the figure's place. Failed: it stops, turns to the error colour and the figure becomes a cross. The figure is tabular and counts with the bar.
- `Steps`: `steps: {id, label, detail?}[]`, `current: number` (index; = length when all done), `onStepSelect?` (makes finished steps buttons), `direction?: "row" | "column"` (default row, column under 30rem by container query). An `<ol>` with `aria-current="step"`. Finished: the number turns into a tick; the line to the next fills first, then the next ring closes round its number. Going back plays the reverse.
- Demo: sending twelve photos home over a slow island connection with uneven steps, Start and Fail and Again; and a booking in four steps with Back and Next.

## swipe-row: `SwipeRow`
Wrap one row of a list.
- `<SwipeRow start={[action]} end={[action, action]}>{row}</SwipeRow>`; `action: {id, label, icon?, onSelect: () => void | Promise<unknown>, colour?: "neutral" | "good" | "danger"}`. The outermost action of a side is what a full swipe does (`full?: boolean`, default true). `theme`, `labels.more` (default "More actions").
- Touch, pen and mouse drag sideways with `touch-action: pan-y`; the first 6px decide the direction. Beneath, actions uncover at the pace of the finger, each widening in turn; past 55% of the width the outermost takes the whole space with a small tick of scale on its icon, and letting go there does it. Otherwise it settles open (if past half the actions' width, or thrown) or closed, by spring from the finger's speed (pure `rest.ts`, node tested). Past the last action there is give.
- Opening one closes any other in the page; a press elsewhere, Escape or a scroll of 24px closes it.
- After a full swipe the row leaves to that side and its height folds away (grid rows), then `onSelect` is called: the app removes it. If the row is still there 400ms after the promise settles, it comes back. `onSelect` from a tapped button is called at once and the row closes.
- Without a finger: on hover or focus a quiet "more" button (three dots) shows at the end and opens the end actions; the actions are real buttons in the tab order only while open. Trackpad two-finger sideways scrolling also works (wheel deltaX), without triggering a full swipe.
- Demo: the guest house's post: six messages (sender, line, time) with Keep on one side and Later and Delete on the other, and an undo line.
