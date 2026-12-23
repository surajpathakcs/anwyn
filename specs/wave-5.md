# Wave 5: brief for one piece each

You own ONE piece. Create only these files, nothing else:

- `packages/anwyn/src/<slug>/**`
- `apps/docs/app/(docs)/<slug>/page.tsx` and `demo.tsx`
- `apps/docs/components/blueprint/<slug>.tsx`, exporting `<Pascal>Blueprint`
- `packages/anwyn/test/browser/<slug>.stage.tsx`, exporting `Stage` (a small app using the piece from `../../dist/<slug>.js`), and `packages/anwyn/test/browser/<slug>.browser.test.ts`

The harness will mount your Stage under the name `<slug>`. If you need a change in a shared file, say so in your report instead of making it.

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
Time is short. Write complete, working source files first (component, engine, css, types, index), then unit tests, then docs page, demo, blueprint, then stage and browser test. Never leave a file half written.
Run only `npx prettier --write <your files>` and your own node, SSR and DOM tests with the commands in packages/anwyn/package.json limited to your files. Do NOT run tsc or eslint (many agents share little memory; the lead runs them), build, start servers, open a browser, use git, or start agents. Shared wiring (package exports, slugs, blueprint index, harness, README) is NOT done yet and is the lead's: don't touch it. Report in under 100 words: exported names, a one-line blurb for the docs list, a README snippet of 3 to 8 lines, doubts.

## Learned on the way
- `margin` and anything else a class should change belongs in `@layer base`.
- A focus moved by script shows a ring after a mouse press: mark `data-anwyn-pointed` on press, clear it on keydown, drop the outline while it's there.
- `internal/throw.ts` (`createTrail`) gives the speed of a finger that lets go. `internal/loop.ts` (`createLoop({target, step})`) runs frames only in view and sleeps when `step` returns false. Browser tests that throw use `fling`/`untilThrown` from `test/browser/helpers.ts`; `untilAsleep` waits for rest.
- Don't use `??`-less `||`, `void` in unions, needless assertions: the lint is strict. Never name a variable `of`. Compare elements in tests with `assert.ok(a === b)`, never `assert.equal`.
- Listen on `document`/`window` with matching add/remove; jsdom has no `setPointerCapture`: guard with `"setPointerCapture" in el`.
- Memory is short on this PC: never run the whole test suite or more than one command that type-checks at a time.

---

## menu: `Menu`, `ContextMenu`
A menu from a button, or from a right click or long press.
- `items: MenuItem[]`: `{id, label, icon?, shortcut?, onSelect?, href?, danger?, disabled?, checked?, items?}` or `{type: "separator"}` or `{type: "heading", label}`; `items` inside makes a submenu. `Menu`: `trigger` (one element, cloned as Tooltip does), `label`, `align?`, `theme`. `ContextMenu`: `children` is the area.
- Grows from the corner nearest its trigger in a `popover="manual"`; pure `place.ts` with flip and shift, node tested. One soft highlight glides between rows (`internal/highlight.ts`). Submenus open after a short rest and forgive a diagonal move towards them (a pure "safe triangle", node tested).
- Press, drag to a row, release chooses, as in `src/select/`. The chosen row blinks once. Full ARIA menu keys, type-ahead, Escape one level at a time, focus back to the trigger. On touch a submenu slides over its parent in place, with a way back.
- Demo: a photo's menu (rename, move to album with submenu, checked "show dates", delete) and a photo area with a context menu.

## table: `Table`
A real `<table>` that sorts, selects and stays readable.
- `columns: {id, header, cell?: (row) => ReactNode, value?: (row) => string | number | null, align?, sortable?, width?}[]`, `rows`, `keyOf`, `caption: string`, `sort/defaultSort/onSortChange`, `selectable?`, `selected/defaultSelected/onSelectedChange`, `actions?` shown for the selection, `empty?: ReactNode`, `loading?`, `stickyHeader?`, `onRowPress?`, `theme`. Generic over the row type.
- Sorting moves rows to their new places (FLIP, only rows in view, interruptible, at most 40), nulls last, stable, `Intl.Collator`; pure `sort.ts`, node tested. `aria-sort`, headers are buttons, the arrow turns.
- Selection: checkbox column, shift ranges, select all with a mixed state, one soft band behind neighbouring selected rows that joins and parts. First column sticks when the table scrolls sideways, with an edge shadow only while there is more. Numbers tabular, aligned to the end. Column edges can be dragged and moved by arrow keys.
- Narrow container (30em): each row becomes a small card with labelled values, in CSS alone.
- Demo: this month's bookings (guest, room, nights, arrival, total, paid), twelve rows.

## chart: `Chart`
Line, area and bar charts in SVG that are pleasant to touch. No library.
- `<Chart kind="area" label data={rows} x="month" series={[{id, name, colour?}]} format? height? yTicks? stacked? theme />`; kinds "line", "area", "bar". Pure `scale.ts` (nice ticks, bands), `path.ts` (monotone curves), node tested.
- Point or slide a finger: a hairline and one glass label glide to the nearest value (snap by x), dots sit on the lines, numbers roll without shifting. Arrow keys do the same and speak it. Switching data or kind morphs the paths from where they are (interpolate values, interruptible).
- First sight: the line draws itself once in view, bars rise. Series names sit at the line's end, not in a legend, unless they'd collide. Gridlines very faint, labels tabular.
- Accessible: `figure` with a real visually hidden `<table>` of the data. Up to 4 series in calm natural colours that differ in lightness too (#3f6b4f, #a8452f, #4f6773, #9a7b4f and dark versions). Server renders the axes and paths at a set viewBox; no hydration mismatch. Resizes without stretching text.
- Demo: nights sold by month this year and last with a switch between kinds; a small bar chart of guests by country.

## upload: `Upload`
Drop files anywhere on it; each lands as a tile and fills as it goes up.
- `onUpload: (file, {signal, progress}) => Promise<void>`, `label`, `hint?`, `accept?`, `multiple?`, `maxSize?`, `maxFiles?`, `onChange?(items)`, `name?`, `labels`, `theme`. A real `<input type="file">` underneath; paste works too.
- Dragging over: the edge lights from where the files are and the sheet lifts; refused files shake their heads and say why. Tiles rise in from the drop point: picture preview (object URLs, revoked) or a paper drawn with its extension, name shortened in the middle so its ending shows, size, a ring round the preview that fills with progress and becomes a tick; retry on failure; cancel aborts. Removing closes the gap (FLIP). Three at once, the rest wait: pure `queue.ts`, node tested, with `accept.ts` and `size.ts`.
- Progress and results in a polite live region, not at every percent. Focus moves sensibly after a removal.
- Demo: sending the house your holiday photos with a pretend upload, one of which fails the first time.

## chat: `Chat`, `Composer`
What every AI product needs, done beautifully.
- `Composer`: `value/defaultValue/onValueChange`, `onSend(text)`, `busy?`, `onStop?`, `placeholder`, `label`, `actions?`, `maxRows?` (8), `suggestions?`, `theme`. Grows by line smoothly, Enter sends and Shift+Enter breaks, never while an input method is composing. The send button's arrow turns into a stop square while busy.
- `Chat`: `messages: {id, from: "me" | "them", content: ReactNode | string, status?: "waiting" | "streaming" | "failed"}[]`, `onRetry?`, `empty?`, `label`, `labels`, `theme`. A sent message rises from the composer to its place. Streaming strings fade in word by word however unevenly they arrive (a smoothing buffer: pure `flow.ts`, node tested), without re-rendering old words. Waiting is three soft dots breathing.
- Follows the end only while the reader is at the end; scrolling up lets go at once and shows a small "to the end" button. `role="log"`, finished messages announced once, not word by word.
- Demo: asking the guest house about ferries and dogs, with written answers streamed locally; stop works.

## slider: `Slider`, `RangeSlider`
- `Slider`: `value/defaultValue/onValueChange/onValueCommit`, `min`, `max`, `step`, `label`, `format?`, `marks?`, `name`, `disabled`, `theme`. `RangeSlider`: two values, `minGap?`, `histogram?: number[]` drawn behind, whose bars inside the range are at full ink.
- Real `<input type="range">`s underneath (one per thumb) for keys, forms and readers; drawn track and thumb. The thumb grows a little when held; its number shows above in a pill that leans with speed, digits rolling. The track thickens under the finger. Press anywhere: the nearest thumb travels there. Soft pull to marks. Past the end it stretches slightly and springs back (`internal/throw.ts` for speed). Two thumbs meeting: the pills push each other apart. Pure `steps.ts` (rounding without float dust, nearest thumb), node tested. RTL.
- Demo: price a night as a range with a histogram and the count of rooms that match; the stove's warmth with marks.

## choice: `Switch`, `Checkbox`, `RadioCards`
- `Switch` and `Checkbox` extend native input props with `label`, `hint?`, `theme`; `Checkbox` has `indeterminate`. `RadioCards`: `options: {value, label, hint?, detail?, icon?, disabled?}[]`, `value/defaultValue/onValueChange`, `name`, `label`, `columns?`, `theme`.
- Real inputs always. Switch: the thumb stretches as it travels and can be dragged, turning back mid way; the ground fills from the thumb outward. Checkbox: the tick draws, the dash becomes a tick, unticking is quicker. RadioCards: one frame glides from card to card (transform and size, interruptible) and the dot goes with it. Work and look right with no script. Invalid state, forced colors.
- Demo: the house's evening settings (porch light, wake me for the northern lights), a packing list with a parent box, and choosing breakfast.
