# Wave 4: brief for one piece each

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

## Learned on the way
- `margin` and anything else a class should change belongs in `@layer base`.
- A focus moved by script shows a ring after a mouse press: mark `data-anwyn-pointed` on press, clear it on keydown, drop the outline while it's there.
- `internal/throw.ts` (`createTrail`) gives the speed of a finger that lets go. `internal/loop.ts` (`createLoop({target, step})`) runs frames only in view and sleeps when `step` returns false. Browser tests that throw use `fling`/`untilThrown` from `test/browser/helpers.ts`; `untilAsleep` waits for rest.
- Don't use `??`-less `||`, `void` in unions, needless assertions: the lint is strict. Never name a variable `of`. Compare elements in tests with `assert.ok(a === b)`, never `assert.equal`.
- Listen on `document`/`window` with matching add/remove; jsdom has no `setPointerCapture`: guard with `"setPointerCapture" in el`.
- Memory is short on this PC: never run the whole test suite or more than one command that type-checks at a time.

---

## dock: `Dock`
- `items: {id, label, icon: ReactNode, href?, onSelect?, current?, badge?: number}[]`, `label: string`, `as?` (link component, as in Button), `magnify?: number` (default 1.7; 1 for none), `reach?: number` (in icon widths, default 2.5), `side?: "bottom" | "left" | "right"` (default bottom: only the direction it grows and where the label appears; it does not position itself on the page), `theme`.
- `<nav aria-label>` with a `<ul>`; items are real links or buttons with `aria-current`, `aria-label`.
- The swell: size follows a raised cosine of the distance from the mouse to each icon's RESTING centre (pure `swell.ts`, node tested), so nothing jitters; icons really take the room (width in the layout or transforms that push the neighbours by the exact sum, your choice, but the one under the mouse must stay under it, and the bed grows with them). Enter and leave ease in and out through a spring on one 0..1 amount, so it can turn back half way. Icons stay crisp (size, not scale, or scale from a larger size down).
- The label: a small pill above the pointed or focused icon; it glides from icon to icon rather than blinking (one element, see `internal/highlight.ts` and how tabs/select use it, or your own transform).
- Press: the icon dips; on select it hops once (WAAPI, 6px, damped). `current`: a small dot beneath. `badge`: tabular count, `99+`.
- Keys: arrows move along, Home/End; the focused icon swells as if pointed at. Touch: no swell from a tap; sliding a finger along swells and lets go on one selects it.
- The bed: frosted paper (backdrop-filter) with a hairline, radius = icon radius + padding. Icons: each sits in a rounded tile using the item's own svg/img at 100%.
- Demo: the guest house's own dock over a photograph: eight tiles in calm natural colours with simple line drawings (kettle, key, boots, map, book, camera, post, moon), one current, one with a badge; it says what was chosen. Second: a plain vertical one, `side="left"`.

## marquee: `Marquee`
- `<Marquee label="Our partners" speed={40}>{children}</Marquee>`: `speed` px a second (negative goes the other way), `gap?`, `lean?: boolean` (default true), `pauseOnHover?` (default true: it slows to rest over half a second, not a dead stop), `fade?: boolean` (soft ends by mask, default true), `direction?: "row" | "column"`.
- Seamless for any number of children: the group is repeated as often as the width needs (measured, at least twice; server renders two), copies `aria-hidden` and `inert`. Pure `wrap.ts` (offset modulo group size, copies needed), node tested. Moves by one transform on the track.
- Drag or throw it with mouse or finger (`touch-action: pan-y`), horizontal wheel too; it keeps the thrown speed, slowing to its own speed in whatever direction it was thrown, then keeps that direction. Scrolling the page adds a little speed in the way you scroll and it settles back.
- It leans: skew up to 8 degrees with the extra speed only, springing back.
- A drag never clicks a link inside. Focus inside brings the focused thing into view and rests it.
- WCAG 2.2.2: a small pause button, shown on focus within or hover, `labels: {pause, play}`; reduced motion: it doesn't move by itself, it can still be dragged and scrolled.
- Demo: names of the island's makers set large in the page's own type with small photos between; and two rows of guests' short notes going opposite ways, slowly.

## stack: `Stack`
- `<Stack top="6rem" step="0.75rem">{children}</Stack>`: each child becomes a card with `position: sticky`; the next slides up over it while the one beneath shrinks to about 0.94, dims a little and shows a `step` of its top edge. `scale?: number` (default 0.94, how far the one beneath goes back at each card, multiplying for deeper ones down to a floor), `gap?`.
- Driven by CSS scroll timelines (`animation-timeline: view()` / named) where supported, on the compositor, with no JS; where not, a small engine (`internal/scroll.ts`, `in-view.ts`) does the same with one variable per card, computed by pure `pile.ts`, node tested. Same picture either way.
- Cards taller than the window must still be readable to the end: such a card sticks by its bottom instead (measure with ResizeObserver, `top: min(var(--top), 100svh - height - 1.5rem)`).
- Works inside a page with any content before and after; the last card rests and the whole pile leaves together. Tab to something in a covered card scrolls it back into sight (`scroll-margin`, or on focusin).
- Plain list semantics: `role="list"` when asked by `as?: "ul" | "ol" | "div"`, default div. Reduced motion: sticky stays, nothing shrinks or dims. Print: all cards in full.
- Demo: four rooms as large cards, photo on one side and words on the other, in calm grounds, in the page's normal scroll (no inner scroller), with enough room that the effect is seen in full.

## navbar: `Navbar`
- `brand: ReactNode`, `items: {id, label, href?, current?, panel?: ReactNode}[]`, `end?: ReactNode`, `label?` (default "Main"), `as?` (link component, as in Button), `sticky?: boolean` (default true), `hideOnScroll?: boolean` (default false: slides away going down, back going up), `labels: {open, close}`, `theme`. Rest/ref/className to the `<header>`.
- Wide: links in a row; one soft mark glides between the pointed or focused links (`internal/highlight.ts`, as tabs do) and rests on the `current` one. An item with a `panel` is a `<button aria-expanded aria-controls>`; all panels share ONE sheet beneath the bar, which moves and changes size from item to item while the old content slides out the way you came from and the new slides in (transform and clip, interruptible, turns back mid way).
- Opens on hover for a mouse (90ms intent; closing waits 160ms, with the gap between bar and sheet covered so it never drops on the way down) and on click/Enter/Space/ArrowDown for all. Escape closes and returns focus; Tab goes from button into its panel and on; pressing outside or following a link inside closes.
- Clear at the top of the page; once scrolled it gains a frosted ground and hairline (an IntersectionObserver on a sentinel, no scroll listener for that).
- Narrow (container query on the header, not the window; 44em): a two-line button whose lines cross into an X; the menu unfolds to fill the rest of the screen, links large, arriving one after another; items with panels open in place. Focus is kept inside, page scroll locked (`internal/scroll-lock.ts`), Escape closes. Both forms in the server HTML; no flash.
- Demo: the guest house's site header in a framed page (not the real page's top), with Rooms (photos and prices), Island (a list of places), Journal, and Book as `end`. A width toggle in the demo shows the phone form.

## accordion: `Accordion`
- `items: {id, title: ReactNode, content: ReactNode, disabled?}[]`, `multiple?: boolean` (default false), `value/defaultValue/onValueChange` (array of open ids), `headingLevel?: 2|3|4|5` (default 3), `theme`.
- Real headings with `<button aria-expanded aria-controls>`; panels are `role="region"`; closed ones use `hidden="until-found"` with `beforematch`, so the browser's find on page opens them. Up/Down/Home/End move between titles.
- Height by `grid-template-rows` 0fr to 1fr, interruptible; words inside rise 6px and sharpen just behind the edge; opening one closes the other in the same breath with no jump of the title you pressed (keep its place on screen if the closing one is above: compensate scroll). The plus turns into a minus by one line rotating away.
- Hairlines between rows; the open row's title at full ink, the others quiet; hover brings a title to full ink. No cards, no boxes.
- Works before hydration as an open or closed document as given. Print shows all answers.
- Demo: the house's real questions (dogs, late arrival, ferry cancelled, breakfast, wifi), warm and short; second: `multiple`, room details.

## lightbox: `Lightbox`
- `photos: {src, alt, width, height, full?, caption?}[]`, `columns?`, `children?: (photo, index, open) => ReactNode` for your own layout, `open/defaultOpen/onOpenChange` (index or null), `labels`, `theme`. Default layout: justified rows, pure `rows.ts` from the ratios, node tested, no layout shift.
- Native `<dialog>` with `showModal`. A pressed photo grows from its thumbnail to its place in the window as one picture (transform and clip from the crop to the whole, radius to 0), the page dims; closing returns it to the thumbnail of the photo now shown (scrolled into view first), interruptible.
- Swipe or drag sideways to the next, following the finger with speed (`internal/throw.ts`), resisting at the ends; arrows, Home/End; neighbours preloaded. Pull down (or up) and it shrinks and the page shows through; let go to close or spring back.
- Zoom: double click/tap at the point, pinch, wheel with ctrl, `+`/`-`/`0`; pan with throw, held to its edges; pure `view.ts`, node tested. `full` is loaded when it opens and swapped with no flash.
- Quiet chrome: count, caption, close and two arrows, fading after 2.5s without movement and back at any move or key. All 44px. Focus returns to the thumbnail. `aria-live` count. Reduced motion: fades.
- Demo: the nine sample photos with captions.

## tooltip: `Tooltip`, `Preview`
- `<Tooltip content side? delay? shortcut? theme>{one element}</Tooltip>`: clones the child with `aria-describedby` and handlers, merging its own (`internal/both.ts`), ref merged (`internal/ref.ts`).
- Shown after 450ms of hover, at once on keyboard focus, never on touch taps; while one is out, or within 300ms of it, the next shows at once and the SAME pill travels and resizes to it (a small module-level store, one tooltip on the page at a time). Pointer can move onto it; Escape hides it; press hides it.
- Rendered in a `popover="manual"` in the top layer, `position: fixed`, pure `place.ts` (side, flip, shift, 8px to spare, arrow position), node tested. It grows from the arrow (scale 0.96, 120ms in, 90ms out). `shortcut` shows key caps.
- `<Preview href title description? image? site? as? theme>{words}</Preview>`: an inline link whose card (photo, title, line, site) shows after 300ms on hover or focus, leaning a little towards the mouse as it moves along the words; the pointer can go into the card. All data is given, nothing fetched. The card is `aria-hidden`; the link stays a plain link.
- Demo: a toolbar of icon buttons with shortcuts, and a paragraph about the island with three previews using the photos.

## date-picker: `DatePicker`, `DateRangePicker`, `Calendar`
- Days are ISO strings "2026-12-23" everywhere, never `Date`, so time zones can't shift them; pure `days.ts` (add, compare, month grid, clamp, parse typed text by locale), thoroughly node tested including leap years and year ends.
- `DatePicker`: `label`, `value/defaultValue/onValueChange`, `min?`, `max?`, `isUnavailable?: (day) => boolean`, `locale?` (default from the page's `lang`, else "en-GB"), `weekStart?` (from locale, fallback Monday), `name`, `required`, `error?`, `labels`, `theme`. `DateRangePicker`: the same with `{from, to}`, `minNights?`, `maxNights?`, two hidden inputs `name.from/.to`. `Calendar` is the bare grid.
- The field can be typed in ("3 jan", "03/01/2027") and tidies on blur; a button opens the calendar in a `popover` placed under it, or as a bottom sheet under 30em.
- Months slide the way you go, interruptible, height smooth between 5 and 6 weeks. Drag or swipe sideways changes month. Press the month's name to choose month and year from a grid.
- One mark glides to the chosen day; a range is one continuous band with round ends which stretches as you point at the last day; choosing an earlier day turns it round. Prices or notes under days through `noteOf?: (day) => ReactNode`. Today has a dot. Unavailable days are struck through and can't be crossed by a range when `minNights`/unavailable say so.
- ARIA grid pattern: roving tabindex, arrows, Home/End, PageUp/PageDown (Shift for years), full date as each day's label, polite month announcement. `Intl.DateTimeFormat` with `timeZone: "UTC"`; same text on server and browser: "today" only after hydration (`internal/hydrated.ts`).
- Demo: booking a stay: range with nightly prices, some nights taken, total nights beneath; and a single date for the ferry.
