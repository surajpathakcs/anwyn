# Wave 8: Tour, Signature, Sidebar, Approach, Sideways, Activity

Approved by the owner on 2026-12-24. One agent for each piece. Everything in `specs/wave-4.md` holds, with the changes at the top of `specs/wave-7.md`.

---

# Tour

Shows someone round your app, a step at a time. **The one idea: one light moves through the page.** The page dims, and a soft-edged opening glides and reshapes from one thing to the next, with a card beside it.

`import { Tour } from "anwyn/tour"; import "anwyn/tour.css";`

```ts
interface TourStep { target?: string | RefObject<Element | null> /* a selector; none: the card in the middle */; title: string; children?: ReactNode; side?: "top" | "bottom" | "left" | "right" /* else wherever there's room */; onEnter?: () => void | Promise<void> /* open a panel first, say */; press?: boolean /* going on by pressing the thing itself */ }
interface TourProps { steps: readonly TourStep[]; open: boolean; onOpenChange: (open: boolean, how: "done" | "left") => void; step?: number; defaultStep?: number; onStepChange?: (step: number) => void; labels?: Partial<TourLabels> /* next, back, done, close, count: (n, of) => "2 of 5" */; theme? }
```
- A modal `<dialog>` in the top layer, focus kept in the card; with `press` the thing itself can be reached too, by mouse and by Tab.
- **The light:** one element whose huge shadow is the dimness (rgb 20 18 15 / 0.55), 8 px bigger than the thing, with the thing's own radius plus 8. It moves by left/top/width/height through a spring (`spring.ts`, pure, critically damped, about 450 ms), interruptible, following the thing when the page scrolls, resizes or the thing moves (one loop, only while something changes).
- **The card:** 20em, paper, radius 1em, an arrowless calm card; `place.ts` (pure) chooses the side with room, always whole in the window, at the lower edge on a phone. Going on, the words cross over in 160 ms while the card glides and its height eases.
- A thing out of sight is scrolled to first (smoothly unless motion is unwelcome), also within its own scroller. A thing that isn't there within 1 s of `onEnter` is skipped with `warnOnce`, in the direction of travel.
- Keys: Right and Left (turned round in RTL), Escape leaves, Enter presses the focused button. The title gets the focus at each step, and "2 of 5" is in its description. Dots show the place, and aren't buttons.
- Closing: the light opens to the whole window and is gone (320 ms); focus returns where it was.
- Reduced motion: fades only.
Demo: a small guest house desk (a search field, today's arrivals, a button), four steps, one with `press`.

---

# Signature

A place to sign. **The one idea: ink.** The line is thin when the hand is quick and swells when it's slow, as from a good pen, and it dries into a clean SVG.

`import { Signature, type SignatureHandle } from "anwyn/signature"; import "anwyn/signature.css";`

```ts
interface SignatureProps extends div props without children/onChange { label: string; name?: string /* the SVG as text in a form */; required?: boolean; disabled?: boolean; onChange?: (signature: { svg: string; strokes: number } | null) => void /* after each stroke */; typed?: boolean /* true: may be typed instead */; weight?: number /* 1 */; error?: string | null; labels?: Partial<SignatureLabels> /* hint "Sign here", undo, clear, type "Type it instead", draw "Draw it instead", typed: "Your name", signed: (n) */; theme?; handle?: Ref<SignatureHandle> }
interface SignatureHandle { clear(): void; undo(): void; toSVG(): string | null; toBlob(options?: { width?: number; type?: "image/png" | "image/webp"; colour?: string }): Promise<Blob | null> }
```
- **Ink** (`ink.ts`, pure, node tested): points from `getCoalescedEvents`, smoothed; the width from speed (or real pen pressure where there is some), eased so it never jumps; an outline polygon with round ends built from both sides, written as one closed path with quadratic curves. A tap makes a dot. Points closer than 1.5 px are dropped; a 20-stroke signature stays under 30 KB.
- The live stroke is drawn once a frame into one SVG path; done strokes are never drawn again. `getPredictedEvents` isn't used.
- Strokes are kept in the pad's own units, so resizing scales them.
- **Looks:** a bed as Input's, ratio 5:2, radius 0.875em, a hairline to sign on at 72% with a small cross at its start; the hint in quiet type, fading as the first stroke starts. Undo and Clear appear at the top corner once there's ink; Clear lets the strokes draw themselves back out in 300 ms, all together, and undo brings a cleared signature back.
- `touch-action: none` on the pad; a palm (a second touch) is ignored. Right button does nothing.
- **Typed:** a text field in a handwriting face (`--anwyn-signature-font`, default `"Segoe Script", "Bradley Hand", cursive`), giving an SVG with text; this is what makes it usable by keyboard, so it's on by default.
- Forms: a hidden input, `required` with a message in the field's manner, reset clears. Screen readers: the pad is a `role="img"` that says "Signed, 4 strokes" or empty; changes are said politely.
- SVG has `viewBox`, `currentColor`, no ids, cropped to the ink with a little room.
Demo: signing the guest book's rules, with the SVG shown beneath, small, as it would be stored.

---

# Sidebar

The menu at the side of an app. **The one idea: it folds to its icons without anything jumping.** The icons don't move at all; the words are drawn back behind them.

`import { Sidebar } from "anwyn/sidebar"; import "anwyn/sidebar.css";`

```ts
interface SidebarItem { id: string; label: string; href?: string; onSelect?: () => void; icon?: ReactNode; badge?: ReactNode; current?: boolean; items?: readonly SidebarItem[] /* a folder; two levels deep at most */ }
interface SidebarGroup { title?: string; items: readonly SidebarItem[] }
interface SidebarProps extends HTML props without children { groups: readonly SidebarGroup[]; label?: string /* "Main" */; brand?: ReactNode; brandSmall?: ReactNode; end?: ReactNode /* the account, at the foot */; folded?: boolean; defaultFolded?: boolean; onFoldedChange?; remember?: string /* localStorage */; open?: boolean; onOpenChange? /* the drawer on a phone */; as?: ElementType; labels?; theme? }
```
- Wide: a column of 16em, sticky, the window's height, its middle scrolling with soft edges (`internal/use-edges.ts`). Folded: 4em. The width moves in 320 ms on the house curve, the words fade in 120 ms and are clipped, never wrapped or squeezed; icons keep their exact place (test it). Ctrl or Cmd with B folds it, unless one is typing.
- One bed glides to the current item (as `internal/highlight.ts` or your own FLIP), and a quieter one follows the mouse.
- Folders open in place (grid rows, 280 ms) with a hairline down their items; a folder with the current item inside starts open, and says so when folded with a small dot. Folded, pressing or resting on a folder opens its items in a small card beside it (popover, top layer); a plain item shows its name the same way.
- **Under 48em of window:** a drawer from the side in a modal `<dialog>`: pull it closed with a finger (`internal/throw.ts`), a press outside, Escape. The piece brings its own small bar button; `open` also lets yours do it.
- `<nav aria-label>`, real lists and links, `aria-current="page"`, folders are buttons with `aria-expanded`. Folded items keep their names for screen readers.
- `remember` is read before paint where it can be and never causes a hydration warning.
- Rough content: 40 items, long names (ellipsis, and the full name in the card), no icons (folded shows the first letter), RTL.
Demo: the guest house's own back office in a framed window: Today, Bookings (Arrivals, Departures, Calendar), Guests, Rooms (four), Messages with a badge, Photos; a button that folds it. The frame is a container, so the drawer's rule must be by container width when `data-anwyn-contained` is set (then the drawer stays within the frame, not a dialog in the top layer): say in the docs what that's for.

---

# Approach

A photo that comes towards you. **The one idea: you scroll into the picture.** It starts as a photo in the page and grows until it fills the window, where your words appear on it; scrolling on, the page continues.

`import { Approach } from "anwyn/approach"; import "anwyn/approach.css";`

```ts
interface ApproachProps extends HTML section props { media: ReactNode /* an img, next/image, video or any element; it's made to cover */; children?: ReactNode /* over the picture, once it's full */; from?: { width?: string /* "min(60%, 40rem)" */; ratio?: number /* 1.5 */; radius?: string /* "1em" */ }; title?: ReactNode /* large words the picture grows through */; length?: number /* how much scroll it takes, in window heights: 1.5 */; shade?: number /* 0.35: dark under the words, 0 to 1 */; theme? }
```
- A tall section with a sticky stage of the window's height (`100svh`, and right when a phone's bar moves). Progress 0 to 1 over `length`.
- **How it grows:** the media always lies at full size and is seen through `clip-path: inset(... round r)`, while it eases from 1.15 to 1: the picture seems to come nearer as its frame opens. Nothing is laid out while scrolling.
- With `title`, its two halves (split at a `<br>` or in the middle by words; `split.ts`, pure) stand before the picture and part to the sides as it grows, blended to stay readable (white over the picture, ink over the page: two copies, one clipped with the picture; the copy is `aria-hidden`).
- The shade comes in the last third, then the children rise 1.5em in turn (`--i`), and can be used only while they're to be seen (`inert` before).
- CSS scroll timelines where they exist (`view-timeline` on the section), else one variable from `internal/scroll.ts` through pure `progress.ts`: the same picture either way, tested at 0, 0.5 and 1.
- Video in it plays only while it's in view (never starts sound).
- Reduced motion, print, no scripts: the picture at full width at once, words below the shade, no tall section.
- Rough: a portrait photo, a window 320 wide or 400 high, words taller than the window (then they scroll as usual after the picture).
Demo: the guest house's glen (`p1018-wide.jpg`), title "The glen / comes to you", three lines of words and a link; in the page's real scroll at full window width.

---

# Sideways

A stretch of the page that travels sideways as you scroll down. **The one idea: scrolling down carries you along.** For a project's story, a year in photos, a process.

`import { Sideways } from "anwyn/sideways"; import "anwyn/sideways.css";`

```ts
interface SidewaysProps extends HTML section props { children: ReactNode /* the stops, side by side; each keeps its own width */; label: string; gap?: string /* "1.5rem" */; pad?: string /* room at both ends: "max(1.5rem, (100vw - 72rem) / 2)" */; pace?: number /* px across for each px down: 1 */; progress?: boolean /* a hairline that fills: true */; heading?: ReactNode /* stays put above */; theme? }
```
- A tall section (`height` = window + distance / pace, measured, set as a variable) with a sticky stage; the track moves by one transform. CSS scroll timelines where they exist, else `internal/scroll.ts`; the same picture either way (`travel.ts`, pure).
- **On touch and under 48em, or when the stops already fit, or are taller than the window:** no taking over of the scroll: an ordinary sideways scroller with snapping and the next stop peeking in.
- **A finger or trackpad sideways** over the wide stage works too: horizontal wheel moves the page's scroll by the same amount.
- **Keyboard:** Tab to something in a stop out of sight brings it in by scrolling the page to the right place (the browser would scroll the track: put that back). Left and Right on the focused region go from stop to stop, smoothly.
- A small parallax for pictures marked `data-anwyn-drift` (4% of their width), compositor only.
- `role="region"` with its label, the stops in a list. Links to an `#id` inside a stop arrive at it.
- Sizes changing (pictures loading, fonts) measure again without a jump of what's on screen.
- Reduced motion: the ordinary scroller. Print: the stops wrap.
Demo: a year on the hill: seven stops (photo and words, in different widths, one only words), heading "From the first snow to the last".

---

# Activity

A year of days in small squares, as on a GitHub profile: commits, runs, words written. **The one idea: the year comes in like a tide, and any day answers when you touch it.**

`import { Activity } from "anwyn/activity"; import "anwyn/activity.css";`

```ts
interface ActivityDay { date: string /* "2026-12-24" */; count: number }
interface ActivityProps extends div props without children { days: readonly ActivityDay[]; from?: string; to?: string /* default the year up to the last day given */; label: string /* "Walks in 2026" */; describe?: (day: ActivityDay) => string /* "3 walks on Tuesday 4 March" */; steps?: readonly [number, number, number, number] /* from which count each shade; default by quarters of what there is */; weekStart?: number; locale?: string; href?: (day) => string; onSelect?: (day) => void; summary?: boolean /* the line beneath with the total, longest run and best day: true */; labels?; theme? }
```
- Days, weeks, names: `internal/days.ts`, `day-words.ts`, `day-keys.ts`, `day-context.ts`; the grid's maths in `year.ts` and `runs.ts` (pure: weeks, month labels that never touch, longest run, shades), node tested over leap years and both week starts. No Date in local time anywhere.
- **Looks:** squares of 0.75em with 0.1875em between, radius 0.1875em, five shades: the bed, then a natural moss (light #cfd8c8, #a3b79c, #6f8f6e, #3f6b4f; dark #2b3a2f, #3f5a46, #5f8568, #8fbf9c) as variables; month names above, three weekday names at the side, a small legend. Wider than its place: it scrolls sideways, starting at the latest day, with soft edges; under 30em it shows the last months that fit whole, with a way to scroll back.
- **The tide:** the first time it's seen, the squares come in week by week from the start, 900 ms in all, by opacity and scale, in CSS with one delay for each week; after that, nothing moves.
- **Touching a day:** one label glides from day to day (top layer), its words from `describe`; the day gets a ring, and its row's and column's names go to full ink. By finger: slide along.
- One `<table role="grid">` or list with real names, one tab stop, `moveDay` keys; with neither href nor onSelect the days aren't buttons but can still be read. A visually hidden sentence gives the summary first.
- 371 squares are cheap: no React state on hover (one engine moves the label), one event listener.
Demo: "Walks from the back door, 2026", made by a fixed rule (say so in the code), more in summer, none on Mondays.
