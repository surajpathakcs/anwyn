# Wave 6: Combobox, Timeline, Booking, Crop

Approved by the owner on 2026-12-23. One agent for each piece. Everything in `specs/wave-4.md` holds (what you own, what to read, the bar, the checks, the report), with these changes:

- Your files exist as empty shells. Fill them; the wiring is done.
- Tests use `eventually` or `waitFor`, never a fixed wait for something to finish. Time is measured with `process.cpuUsage`, never the clock.
- In a browser test, measure or press inside something that opens only after its animations are over (`document.getAnimations()`).
- Content is rough in real life: one item, forty items, a 60-letter word, no picture, right to left. Nothing may spill, at 320 px too.
- StrictMode mounts everything twice in development. A test covers it.
- Icons are drawn as paths: 1.5 stroke, round caps, 16 or 24 grid.

---

# Combobox

A field you type in to find something, and pick one or several. **The one idea: what you pick travels.** The words of the chosen row lift out of the list and settle in the field as a tag, while the other tags make room.

`import { Combobox, MultiCombobox } from "anwyn/combobox"; import "anwyn/combobox.css";`

```ts
interface ComboboxOption { value: string; label: string; detail?: ReactNode; icon?: ReactNode; group?: string; keywords?: string /* found by these too, never shown */; disabled?: boolean }
interface SharedProps extends div props without children/onChange/defaultValue {
  options: readonly ComboboxOption[];
  label: string;                         // shown above the field, and its name
  placeholder?: string;
  onSearch?: (text: string) => void;     // you search: options are shown as given, unfiltered
  loading?: boolean;                     // a quiet line under the field's edge; the old rows stay, dimmed
  onCreate?: (text: string) => void;     // offers 'Add "text"' as the last row when no label equals it
  name?: string; required?: boolean; disabled?: boolean;
  message?: string;                      // an error, under the field; sets aria-invalid
  labels?: Partial<ComboboxLabels>;      // empty: "Nothing found", results: (n) => "4 results", add: (text), remove: (label), clear, open, removed: (label), added: (label)
  theme?: Theme;
}
interface ComboboxProps      { value?: string; defaultValue?: string; onValueChange?: (value: string) => void }        // "" is none
interface MultiComboboxProps { value?: readonly string[]; defaultValue?; onValueChange?: (values: string[]) => void; max?: number }
```

**Finding** (`match.ts`, pure): case and accents don't count (`String.normalize("NFKD")`). Every typed word has to be found. Best first: the label starts with the text, a word in it starts with the text, it's inside, only in `keywords`; ties keep their order. Groups keep their order and vanish when empty. The found letters are drawn in full ink and weight 600 inside a quieter label (`parts(label, text)`, mapped back to the original letters, also with accents).

**The field** looks like our Input (see `src/input/input.css`: 3.5em high, bed, inset hairline, radius 0.875em), the label above it at 0.875em. In MultiCombobox it holds tags that wrap, and grows in height smoothly; the input takes the rest of the last line, at least 6em, or a line of its own. A tag: bed at double strength, radius 0.5em, the label cut with an ellipsis at 16em, a cross of 24 px (44 px target on touch).

**The list** opens under the field at its width, or above it if there's more room there, as `popover="manual"` in the top layer (see how `src/select/use-unfold.ts` and `lay.ts` do it; write your own smaller version). 6 px gap, at most 18em or the room there is, scrolls inside. It follows the field when the page scrolls or the field grows. Rows, highlight and paper as in Select, with `useHighlight` from `internal/highlight.ts`. It opens on typing, on a press of the field, and on ArrowDown; not on mere focus.

**Keys.** Down and Up move (and open), Home and End stay the text's, PageUp and PageDown move by 8, Enter chooses (and never sends a form while the list is open), Escape closes the list, and pressed again empties the text, Tab closes without choosing. First match is highlighted while typing. MultiCombobox: Backspace in an empty input marks the last tag, again removes it; Left at the start of the text goes into the tags, Left and Right move among them, Delete or Backspace removes the one you're on and goes to its neighbour, any letter goes back to the input. IME: do nothing while `isComposing`.

**One:** the field shows the choice's label; focusing selects its text; typing filters; leaving without choosing puts the label back; emptying the text and leaving chooses none. A cross clears it.
**Several:** choosing keeps the list open and empties the text; chosen rows stay, ticked, and choosing one again takes it out. At `max` the other rows are disabled.

**Motion** (`travel.ts`, no React, WAAPI, ids start `anwyn-combobox-`): the row's label is copied into a fixed layer in the top layer and moves from its box to the tag's text box in 380 ms on the house curve, while the tag's bed fades in under it and the tag's own text waits hidden; then the copy goes. Other tags glide to their new places (FLIP, from where they are on screen now) in 320 ms. A removed tag shrinks and fades in 140 ms. Interrupting is fine: many picks in a row must each land. Reduced motion: all at once.

**Screen readers.** `input[role=combobox][aria-autocomplete=list][aria-expanded][aria-controls][aria-activedescendant]`, `[role=listbox]` (`aria-multiselectable`), tags in a `ul` named "<label>, chosen", their buttons named by `labels.remove`. One polite region says results after typing stops for 400 ms, and what was added or removed.
**Forms.** Hidden inputs, one for each value. `required` through `setCustomValidity` on the visible input. A form's reset goes back to the default.

Demo: a guest house's booking desk: "What do you need?" (several: walking boots, a packed lunch, a cot, a dog bed, early breakfast, a map, binoculars and so on, in groups, with icons on a few), "Guest" (one, 40 names, `detail` = room), and one that searches with a made-up delay (`setTimeout` in a handler) and `onCreate`.

---

# Timeline

Years of work, or a changelog, down a line. **The one idea: the line is inked as you read.** Its ink follows your scroll and fills each mark as it gets there, while the year stays beside you and rolls over to the next.

`import { Timeline } from "anwyn/timeline"; import "anwyn/timeline.css";`

```ts
interface TimelineItem {
  id: string;
  year?: string;          // what stays beside the entries, such as "2023" or "v2". Neighbours with the same one share it.
  when?: ReactNode;       // "March to June"
  title: ReactNode;
  place?: ReactNode;      // a quieter line: a company, a version
  text?: ReactNode;       // always shown
  detail?: ReactNode;     // opens in place with a button
  media?: ReactNode;      // a picture under the text
}
interface TimelineProps extends div props without children {
  items: readonly TimelineItem[];
  label?: string;                    // the list's name
  open?: readonly string[]; defaultOpen?: readonly string[]; onOpenChange?: (ids: string[]) => void;
  labels?: { more?: string /* "More" */; less?: string /* "Less" */ };
  theme?: Theme;
}
```

**DOM.** `div.anwyn-timeline > ol[aria-label] > li.anwyn-timeline-group (one for each run of the same year) > p.anwyn-timeline-year + ol > li.anwyn-timeline-entry`. The year is real text in every group, for screen readers and without scripts.

**Wide** (container from 40em): three columns: year (5em, large, 2.25em, weight 500, tabular, tight), line, entries. The year is `position: sticky` (top: `--anwyn-timeline-top`, 6rem) inside its group, so each group pushes the last one away with no script. **The rolling:** when one year hands over to the next, both visible digits columns roll: draw a single sticky year in the column over all groups (`aria-hidden`), its digits rolling like wheels (write your own small roll in `roll.ts` + CSS: each character that differs slides 1em, up when going down the page and down when going up, 420 ms, interruptible by transition), and keep the groups' own years visually hidden there. Text that isn't digits of equal length cross-fades instead.
**Narrow:** the year is a small sticky line at the top of its group (paper behind it, 0.875em, weight 500); no rolling.

**The line** is 1.5 px, quiet; the ink over it is the text's colour, drawn with `transform: scaleY(var)` on one element. It reaches the point of the page that is at 60% of the window's height, and never past the last entry's end. Each entry has a mark: a 9 px ring in the paper's colour that fills from its middle (260 ms) when the ink reaches it, and empties on the way back. The current entry's title is in full ink and the others stay readable (4.5:1), so this is a shift of tone and never a dimming to grey.
Use the shared scroll listener in `internal/scroll.ts` and measure in `ink.ts` (pure: given tops, heights, the reading point, gives the share and the index). Nothing runs unless the page scrolls and the piece is in view. Entries opening or pictures loading move the marks: a ResizeObserver measures again. If the last entries can't reach 60% because the page ends, the ink still finishes: at the end of the page it's full.

**Detail** opens with a button "More" under the text (`aria-expanded`, `aria-controls`, its name includes the title for screen readers). `grid-template-rows` 0fr to 1fr, 360 ms, closed content `inert`. The entry's top stays where it is.

**Reduced motion:** the line is all ink, all marks filled, the year changes at once. Without scripts: the same (`@media (scripting: none)`).
Edge cases: one item (a mark, no line under it), no years at all (the column goes), a year of a long word (wraps nowhere: ellipsis at the column), items changing while it's on screen.

Demo: a photographer's career (reuse the tone of `apps/docs/sections/experience.tsx`, but write other entries, eight of them across five years, two with details, one with a sample photo), and below it a changelog with `year="v2.1"`.

---

# Booking

Choose a day, then a time. For "book a call" in a portfolio, a table, a room viewing. **The one idea: the month folds to your week.** Press a day and the other weeks fold away; the free times open under the week that stays. Press a time and it settles into a summary to confirm.

`import { Booking } from "anwyn/booking"; import "anwyn/booking.css";`

```ts
interface BookingChoice { start: string; end: string /* ISO instants */; timeZone: string; data: FormData }
interface BookingProps extends div props without children {
  slots: readonly string[];              // free starts as ISO instants: "2026-12-29T09:00:00Z". Any order.
  duration: number;                      // minutes
  title: string;                         // "Introductory call"
  onBook: (choice: BookingChoice) => Promise<void>;   // reject if it's gone
  children?: ReactNode;                  // your own fields for the last step (name, e-mail)
  month?: string; defaultMonth?: string; onMonthChange?: (month: string) => void;  // "2026-12"; default the first free slot's
  loading?: boolean;
  timeZone?: string;                     // default the visitor's own
  locale?: string; weekStart?: number;
  labels?: Partial<BookingLabels>;
  theme?: Theme;
}
```

**Days and zones** (`slots.ts`, pure, tested across a daylight-saving change and with Kathmandu, +05:45): group the slots by their day in the chosen zone with `Intl.DateTimeFormat(..., { timeZone }).formatToParts`; drop those that aren't dates (`warnOnce`), sort, no doubles. Use `internal/days.ts`, `internal/day-words.ts`, `internal/day-keys.ts` and `internal/day-context.ts` for everything about days. The server and the first paint know neither the zone nor today: they use `timeZone ?? "UTC"` and no "today", then switch without a hydration warning (`useSyncExternalStore`, as `day-context.ts` does). Past slots aren't offered once the time is known.

**Step 1, the month.** Title (0.9375em, the month's name with previous and next buttons), a quiet line with `duration` ("30 min"), the grid. Free days: ink, weight 500, on a soft round bed; the others: quiet, no bed, not pressable. Today has a small dot. A day is a square with a full radius; hover deepens the bed; the chosen one is a solid ink disc. Previous stops at the present month; a month without free days says "Nothing free this month" with a button to the next month that has some.
**Step 2, the times.** The other weeks fold (each week is a grid row going `1fr` to `0fr`, 420 ms, house curve) and the chosen week stays, still pressable, so changing the day is one press; "Back to the month" (the title with an arrow) unfolds it. Under it the full date and the times as buttons in a grid (`minmax(5.5em, 1fr)`), under quiet headings Morning, Afternoon and Evening when there are more than six. They arrive staggered by 18 ms, at most 200 ms in all. The locale's own 12 or 24 hours.
**Step 3, the summary.** The pressed time grows into a card (FLIP of the button's box, 420 ms): title, full date, "09:00 to 09:30", the zone. Under it your `children` and the button "Confirm", all in one `<form>`. "Change" goes back to the times. While `onBook` runs, the button says so and can't be pressed twice.
**Done:** the card stays, a tick draws itself, "Booked". **Refused:** back to the times with the message "That time has just gone. Please choose another." and that slot taken out; the fields keep what was typed.

**The zone** is a line at the bottom: a globe icon and "Times in Kathmandu (GMT+5:45)". It's a real `<select>` laid invisibly over it, with `Intl.supportedValuesOf("timeZone")` where there is one; changing it keeps the chosen instant.

**Keyboard and screen readers.** `role="grid"` named by the month, one tab stop, `moveDay` for the keys, each day named "Tuesday 29 December 2026, 4 times free". Moving to a day in another month turns the page. On each step the focus goes to its heading (`tabIndex={-1}`, no ring if a pointer was used); back returns it to the day or time it came from. One polite region for the month, "No times" and Booked.
Reduced motion: the folds and the card are simply there, or fade for 150 ms.
Width: 24em at most by default (`@layer base`), all of the space it's in below that; at 280 px the cells shrink, nothing spills. The height follows its content smoothly, never jumps.

Demo: "Introductory call, 30 min" with slots made from a fixed date in 2027 so that the page is the same every day (say why in the code), Name and E-mail as plain styled inputs, `onBook` waiting 900 ms; the 11:00 slot of the first day is always refused so that people can see it.

---

# Crop

Fit a photograph into a frame. For avatars and covers. **The one idea: the photo has weight.** It glides on when you let it go, stretches a little past its edge and springs back, and when you're done it shrinks into the place it was for.

`import { Crop } from "anwyn/crop"; import "anwyn/crop.css";`

```ts
interface CropArea { x: number; y: number; width: number; height: number; turn: 0 | 90 | 180 | 270 }  // in the photo's own pixels, after the turn
interface CropProps extends div props without children {
  src: string | Blob;
  alt: string;
  ratio?: number;                        // width by height, default 1
  shape?: "round" | "rect";              // default "round" when ratio is 1, else "rect"
  size?: number;                         // the result's width in px, default 512; never larger than what's in the frame
  type?: "image/jpeg" | "image/webp" | "image/png"; quality?: number;   // default jpeg, 0.9
  maxZoom?: number;                      // default 4
  crossOrigin?: "anonymous" | "use-credentials";
  onDone: (result: Blob, area: CropArea) => void;
  onCancel?: () => void;                 // shows the button
  into?: RefObject<HTMLElement | null>;  // where the result flies to
  labels?: Partial<CropLabels>;          // photo: "Move the photo", zoom: "Zoom", turn: "Turn", cancel, done: "Use photo", failed: "This photo can't be opened", help
  theme?: Theme;
}
```

**Looks.** The stage is a quiet box (radius 1em, at most 26em wide, `aspect-ratio: 1`, or the frame's if wider). The whole photo is seen: at full strength inside the frame and, outside it, under paper at 78% so you see what you leave out. The frame is a hairline of white with a faint dark one outside it. While a hand moves the photo the cover lightens to 55% and thirds appear as hairlines in the frame, both easing in 160 ms; they go 300 ms after the photo rests. Under the stage, one row: a small photo icon, the zoom as a slim slider with a round thumb, a larger photo icon, and the turn button; then Cancel (quiet) and Use photo (ink pill).

**How it moves** (`engine.ts`, no React; maths in `internal/view.ts`, which Lightbox shares, plus your own pure `area.ts`): the photo always covers the frame. Dragging follows the finger; past an edge it follows at a third. Let go with speed (`internal/throw.ts`) and it glides on, slowing down (time constant 325 ms), and what goes past an edge springs back critically damped, with no bounce. Pinch zooms about the fingers' middle, the slider and keys about the frame's middle. Wheel: with ctrl or a trackpad's pinch always; a plain wheel only while the stage has the focus, else the page scrolls. Double tap or double click: twice as close there, or back out. Turn: a quarter to the right, the photo turning with 380 ms on the house curve while it grows or shrinks to cover, keeping what's in the frame's middle; many presses in a row add up. One loop (`internal/loop.ts`), asleep at rest; the photo is moved with one `transform`.
`touch-action: none` on the stage: here the gesture is the point (exception to CONVENTIONS §10, say so in the docs).

**Keys.** The stage is one tab stop (`role="group"`, named by `labels.photo`, described by `labels.help`): arrows move by 2% of the frame, with shift 10%, + and - zoom, 0 resets, R turns. The slider is a real `<input type="range">` with "1.4 times" as its value text.

**Done.** Draws the frame's part to a canvas at `size` (steps of a half when it shrinks much, so it stays sharp; a white ground for jpeg), `toBlob`, then `onDone`. If `into` is there, a picture of the result flies from the frame to its box in 520 ms on the house curve, its corners becoming that element's; it lives in the top layer, outside React, so it's fine that you take Crop away in `onDone`. The target is held out of sight till it lands (an `opacity` animation, as `lift` in `internal/grow.ts`). Reduced motion: no flight.
The button is busy until the blob is there; a second press does nothing.

**When things go wrong.** A photo that can't be opened: the message in the stage, Done disabled, `data-anwyn-state="error"`. From another site without CORS: `toBlob` throws, so `warnOnce` with the fix and show the message. A photo smaller than the frame is enlarged to cover it. Phones' turned photos (EXIF): browsers turn `<img>` and `drawImage` alike, so use the `<img>` itself. A Blob's object URL is given back. `src` changing starts afresh. The stage changing size keeps what's in the frame.

Tests must include: the area for a known view, exact, for all four turns; an 800x400 photo cropped to its left half gives a blob with the left half's colour (browser); a throw glides on and rests inside the edges; nothing runs at rest.

Demo: an avatar beside a "Choose a photo" file input, and three sample photos to start from; Use photo flies into the avatar, which then shows the result. Below it a 16:9 cover.
