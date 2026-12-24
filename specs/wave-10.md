# Wave 10: the things people look for and we don't have

Asked for by the owner on 2026-12-24: the library should be large, with everything people look for ready made in one place. Compared that day with shadcn, Mantine, Base UI and Kibo.

Everything in `specs/wave-4.md` holds (what you own, what to read, the bar, the checks, the report), with the changes at the top of `specs/wave-7.md`, and these:

- You may own more than one piece. Finish the first before starting the next.
- The docs run at http://localhost:3461 on the library's source, so your page is live at `/<slug>`. **Look at it.** Drive it with playwright-core from `packages/anwyn` (`chromium.launch({ channel: "chrome" })`), with scripts and pictures in the scratch folder you're given. See it at 1280 and 390 px, light and dark, by mouse, keyboard and real touch, with reduced motion. Look at your pictures and fix what you don't like. Don't stop, restart or build anything: the browser tests need a build, so write them and the lead runs them.
- **What a `className` should change goes in `@layer base`** on the root: display, position, size, padding, margin, border, radius, background, colour, font, shadow. Everything inside stays out of the layer. See `button/base.css`. Tailwind classes on the root must work: try `hidden`, `absolute`, `rounded-xl`, `px-8`, `bg-red-600` as fits.
- **A control that holds a value works in any form:** use `internal/form-value.tsx` as `src/select/` does, so a form is told of each change, and Form can focus and describe it.
- Your part of `packages/anwyn/README.md` has a heading and an opening line. Add the example there, and touch nothing else in the file.
- Don't promise in the docs what you haven't seen work.

---

# Popover

Anything you like, beside the button that opened it. **The one idea: it grows from the button's own edge, and goes back into it.**

`import { Popover } from "anwyn/popover"; import "anwyn/popover.css";`

```ts
interface PopoverProps extends div props without children/content/title {
  /** The button. It gets the ref, the handlers and the ARIA. */ children: ReactElement;
  content: ReactNode | ((close: () => void) => ReactNode);
  label?: string;                 // the panel's name; without it the button names it
  side?: "top" | "bottom" | "left" | "right" /* bottom */; align?: "start" | "center" | "end" /* center */;
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  openOn?: "press" | "hover" /* press; hover also opens by press and focus, waits 120 ms, and forgives the way across the gap */;
  arrow?: boolean /* false */; theme?: Theme;
}
```
- The native `popover` attribute and the top layer, so nothing clips it. Placed by our own maths (read `tooltip/place.ts` and `menu/place.ts`; put yours in `place.ts`, pure, node tested): flips to the side with more room, slides along to stay 8 px inside the window, never wider than the window, scrolls inside when it's taller than the room. Follows its button while the page scrolls, and closes when the button leaves the view.
- `role="dialog"`, not modal. Focus goes to the first thing that can take it, or the panel; Tab past the end closes it and carries on after the button; Escape closes only the innermost and gives the focus back. A press outside closes it and still does what it was meant to do. With `openOn="hover"` the focus stays put.
- One inside another works (closing the outer closes the inner). So does a Select or a Dialog of ours inside.
- Movement: scale 0.96 and 0 opacity from the point on the button's edge, 200 ms in, 130 ms out, may turn back halfway.
- On a phone narrower than 480 px it stays a popover, as wide as it needs, up to the window less 16 px.
Demo: a room card's "Rates" button that opens a small panel with a price for each season and a field for a note; and a hover one on a guest's name.

# Color picker

**The one idea: the colour is under your finger, and you always know its name and whether words can be read on it.**

`import { ColorPicker, ColorField } from "anwyn/color-picker"; import "anwyn/color-picker.css";`

```ts
interface ColorPickerProps extends div props without onChange/defaultValue {
  value?: string; defaultValue?: string /* "#a8452f" */; onValueChange?: (value: string) => void /* while dragging */;
  onValueCommitted?: (value: string) => void /* on letting go */;
  alpha?: boolean /* false */; swatches?: readonly (string | { color: string; label: string })[];
  format?: "hex" | "rgb" | "hsl" | "oklch" /* hex: what you get back */; against?: string /* shows the contrast with this colour, as a ratio and AA or AAA */;
  name?: string; disabled?: boolean; label: string; labels?: Partial<ColorPickerLabels>; theme?: Theme;
}
/** A field with a swatch and the value typed, that opens the picker beside it. */
interface ColorFieldProps extends ColorPickerProps { hint?: ReactNode; error?: string | null; required?: boolean }
```
- `colour.ts`, pure, node tested with exact numbers: parses and writes hex (3, 4, 6, 8), rgb, hsl, oklch, both the old and new spelling; the hue is kept when the colour goes grey or black; contrast by WCAG 2.
- The square (saturation and value), a hue rail, an alpha rail over a checkerboard. The thumb is a clear lens showing its own colour, ringed so it's seen on any. Pressing anywhere jumps there and carries on as a drag; the thumb grows a little under a finger so it isn't hidden.
- The eyedropper only where the browser has `EyeDropper`. Swatches are radio-like buttons with the chosen one ticked, in an ink that can be read on it.
- Keys: the square is two sliders for a screen reader (`role="slider"`, `aria-valuetext` such as "Saturation 62%, brightness 80%"), arrows by 1, Shift by 10, Home and End; rails the same. The typed value is read on Enter and on leaving, accepts any spelling, and goes back with a nudge if it can't be read.
- `touch-action: none` only on the square and rails.
Demo: the colour of a room's door, with the door drawn beside it, `against` its lettering, and a few heather, moss and slate swatches.

---

# Avatar

`import { Avatar, AvatarGroup } from "anwyn/avatar"; import "anwyn/avatar.css";` **The one idea: there is always someone there.** Initials first, on a quiet colour of their own; the photo fades in over them when it's ready and never flashes; if it fails, nothing changes.

```ts
interface AvatarProps extends span props without children { name: string; src?: string; status?: "online" | "away" | "busy" | "offline"; statusLabel?: string; shape?: "circle" | "square" /* circle */; theme?: Theme }
interface AvatarGroupProps extends div props { children: Avatars; max?: number /* 4 */; total?: number /* when you haven't loaded them all */; label: string; onMore?: () => void /* makes "+5" a button */; labels?: … }
```
- `initials.ts`, pure, node tested: "Ada Lovelace" AL, one word one letter, "Dr. van der Berg", emoji and scripts that aren't Latin (first grapheme, `Intl.Segmenter` when there is one), empty. The tint comes from the name, from six muted natural tones that all pass 4.5:1 with their ink in both themes.
- Size is font-size: `text-4xl` works, and so does `size-12` (container units). The status dot sits in a real notch cut by a mask, so it works on any background.
- The group overlaps with the same notch cut; pointed at (or focused), it spreads so each face can be seen, and the row's width in the layout doesn't change. Works with SSR and no JavaScript; `alt` once, not twice.

# Badge

`import { Badge } from "anwyn/badge"; import "anwyn/badge.css";` **The one idea: when it changes, you see it change.** Its words roll from the old to the new and its width follows; nothing beside it jumps.

```ts
interface BadgeProps extends span props { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "info" /* neutral */; look?: "soft" | "solid" | "outline" /* soft */; dot?: boolean; pulse?: boolean /* the dot breathes: something is live */; count?: number; max?: number /* 99: "99+" */; onRemove?: () => void; removeLabel?: string; announce?: boolean /* says changes politely */; theme?: Theme }
```
- Aligned with the text beside it, at any size, without moving the line. `onRemove` makes it a chip: it folds away before it's called, and Backspace or Delete on its button does the same, the focus going to the next chip or the one before.

# Alert

`import { Alert, Banner } from "anwyn/alert"; import "anwyn/alert.css";` A message that stays in the page. **The one idea: it makes room for itself, and gives it back.** Its height opens and closes, so nothing jumps.

```ts
interface AlertProps extends div props without title { tone?: "info" | "good" | "warn" | "bad" /* info */; title?: ReactNode; children?: ReactNode; action?: ReactNode; icon?: ReactNode | null; open?: boolean; defaultOpen?: boolean /* true */; onOpenChange?: (open: boolean) => void /* gives it a close button */; live?: "off" | "polite" | "assertive" /* off for one that's there from the start; bad ones that appear are assertive */; labels?; theme? }
interface BannerProps extends the same { sticky?: boolean; remember?: string /* localStorage key: once closed it stays closed, with no flash of it on the next visit */ }
```
- Icons drawn, one for each tone, told apart by shape and not only by colour. Focus goes somewhere sensible when a focused one closes. A `Banner` is the width of the page, one line that wraps on a phone, with the close button always in reach.
Demos for all three: the guest house's staff, a booking whose status changes, a storm warning for the ferry.

---

# Breadcrumbs

`import { Breadcrumbs } from "anwyn/breadcrumbs"; import "anwyn/breadcrumbs.css";` **The one idea: it always fits on one line, and never hides where you are.** When there's no room the middle folds into "…", a menu of what it holds; the first and the last stay.

```ts
interface BreadcrumbsItem { label: string; href?: string; icon?: ReactNode; onSelect?: () => void }
interface BreadcrumbsProps extends nav props { items: readonly BreadcrumbsItem[]; label?: string /* "Breadcrumbs" */; separator?: ReactNode; as?: ElementType /* the link */; structured?: boolean /* adds BreadcrumbList JSON-LD, needs `base` */; base?: string; labels?; theme? }
```
- Measured before paint, folds and unfolds as its room changes with the crumbs sliding, not blinking. The server draws all of it, on one line that's clipped, never wrapped. `fold.ts` pure and tested. `aria-current="page"`. JSON-LD escaped so no label can close the script.

# Pagination

`import { Pagination } from "anwyn/pagination"; import "anwyn/pagination.css";` **The one idea: the numbers stay under your finger.** The row never changes width, so Next is in the same place however often it's pressed; one mark glides to the page.

```ts
interface PaginationProps extends nav props without onChange { page?: number; defaultPage?: number; pages: number; onPageChange?: (page: number) => void | Promise<unknown> /* a promise shows a quiet ring on the page being loaded */; hrefFor?: (page: number) => string /* real links */; as?: ElementType; around?: number /* 1 */; compact?: "auto" | boolean /* auto: "3 of 40" when narrow */; label?: string; labels?; theme? }
```
- `pages.ts` pure and tested: always the same number of cells. The gap "…" is a small field: press it, type a page, Enter. A page that fails puts the mark back.

# Resizable

`import { Resizable, ResizablePanel } from "anwyn/resizable"; import "anwyn/resizable.css";` Panes with an edge you can pull. (Not `Panels`, which are photographs.) **The one idea: the edge has weight.** It holds a little at the sizes that matter, and folding a pane away takes a clear pull past its smallest.

```ts
interface ResizableProps extends div props { direction?: "row" | "column" /* row */; remember?: string; onLayout?: (sizes: number[]) => void; children: ResizablePanels /* 2 or more */; labels?; theme? }
interface ResizablePanelProps extends div props { defaultSize?: number /* percent */; min?: number | string /* 10, or "12rem" */; max?: …; collapsible?: boolean; collapsed?: boolean; onCollapsedChange?: …; snap?: readonly number[]; label: string }
```
- `sizes.ts` pure and tested: pushes on to the next pane when one is at its smallest; sizes always make 100. Sized by CSS (`flex-grow`), so the server's first picture is right and the window may change size without JavaScript. Dragging writes styles, not state. An `iframe` inside doesn't steal the drag.
- `role="separator"` with values, arrows by 5%, Shift by 1%, Home, End, Enter folds and unfolds; double click goes back to the start. 44 px to grab on touch, a hairline to look at. One inside another works, and where two edges cross, both can be pulled from the crossing.
Demos: folders of a guest house's files; forty pages of guests; a mail-like view with three panes.

---

# Event calendar

`import { EventCalendar } from "anwyn/event-calendar"; import "anwyn/event-calendar.css";` The week or month a business runs on. **The one idea: an event is a thing you can pick up.** Drag it to another time and the time it would have is written on it as it goes; pull its edge to make it longer; draw on empty space to make one. Let go in the wrong place and it glides home.

```ts
interface CalendarEvent { id: string; title: string; start: string /* "2026-12-24T09:30", or "2026-12-24" for all day */; end: string /* not included */; tone?: "neutral" | "moss" | "rust" | "slate" | "straw" | "heather"; note?: string; locked?: boolean }
interface EventCalendarProps extends div props without onChange/onSelect {
  events: readonly CalendarEvent[]; label: string;
  view?: "day" | "week" | "month" | "list"; defaultView?: …/* week; list below 30rem of its own width unless set */; onViewChange?; views?: readonly …[];
  date?: string; defaultDate?: string; onDateChange?: (date: string) => void;
  onMove?: (event: CalendarEvent, change: { start: string; end: string }) => void | Promise<unknown>; // makes them movable; rejected, it glides back and says so
  onCreate?: (span: { start: string; end: string }) => void; onOpen?: (event: CalendarEvent) => void;
  hours?: [number, number] /* [0, 24], what the day holds */; scrollTo?: number /* 8 */; step?: number /* 15 minutes */; weekStart?: 0..6; days?: readonly number[] /* leave out weekends */;
  locale?: string; labels?: Partial<EventCalendarLabels>; theme?: Theme;
}
```
- **Times are wall-clock strings**, never `Date`: a guest house's 9 o'clock is 9 o'clock. Use `internal/days.ts`, `day-words.ts`, `day-context.ts`, `day-keys.ts`. The docs say so, and show in two lines how to turn a UTC time into one.
- Pure and node tested: `lanes.ts` (events that overlap share the width; many at once; ones that touch don't overlap), `spans.ts` (all-day and many-day bars in month rows and the all-day strip), `move.ts` (time under the pointer, steps, past midnight, the edges, a day with 23 hours isn't special).
- Week and day: hours down the side, a line for now that moves by itself (asked of the browser after mount), all-day strip on top, sticky heads. Month: bars and lines with "3 more", which opens that day. List: what's coming, by day, for phones and for reading. Changing view or going on a week moves the way time goes, 260 ms, and can be interrupted.
- Dragging: at 60 fps with 200 events (transform on a copy, no React state while moving), edge scrolling (`internal/edge-scroll.ts`), Escape puts it back. By finger: hold 300 ms to lift, so the page still scrolls.
- **Keys and screen readers:** one tab stop in the grid, arrows go between events and empty times, Enter opens or makes one. On an event: Space lifts, arrows move by a step or a day, Shift with arrows changes the length, Space drops, Escape puts back, and each step is said ("Thursday 24 December, 9:45 to 10:45"). An event's name says its title, day and times. A real list underneath for the list view.
- Rough: forty events in a day, one of 10 minutes (still readable and pressable), one across three weeks, a 60-letter title, right to left, 320 px.
Demo: the guest house's week, arrivals, breakfasts, a boiler visit, movable, with what was changed written underneath.
