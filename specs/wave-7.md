# Wave 7: Fields, Form, Headline, Peek, Gallery, Board

Approved by the owner on 2026-12-24. One agent for each piece. Everything in `specs/wave-4.md` holds (what you own, what to read, the bar, the checks, the report), with these changes:

- Your files exist as empty shells. Fill them; the wiring is done.
- **Split from the start.** The component file only composes (under 150 lines). State and verbs go in a `use-<slug>.ts`, engines in plain modules without React, maths in pure files with node tests, default words in `labels.ts`. No file over about 220 lines, CSS apart. Each starts with a line saying what it's for, unless its name does.
- Every word a visitor can see or hear comes from `labels` and has an English default.
- Tests use `eventually` or `waitFor`, never a fixed wait for something to finish. Something short-lived is counted with a MutationObserver, never looked for. Time is measured with `process.cpuUsage`. Text from `Intl` differs between systems: never compare a whole string of it. Mount with `{ width }` in the harness; the stage is 480 px wide otherwise.
- Real content is rough: one item, forty items, none, a 60-letter word, no picture, right to left. Nothing may spill at 320 px.
- StrictMode mounts twice; a test covers it. Cleanup leaves nothing behind (`assertClean`).
- `overflow: visible` on an `<img>` stops its rounded corners from clipping.
- Docs demos set a piece's variables with `style`, not with a Tailwind class (utilities are layered and lose).
- In the blueprint, a `Dim` line needs `side={-1}` to sit left of or below its shape: keep it off labels.
- Icons are drawn as paths: 1.5 stroke, round caps, 16 or 24 grid.

---

# Fields

The two fields every form still needs, in Input's family. **The one idea: they fit what you put in them.** The text area is always as tall as its words, and a number can be dragged like a dial.

`import { TextArea, NumberField } from "anwyn/fields"; import "anwyn/fields.css";`

Look and behaviour of the field, label, hint and error: exactly as `src/input/` (read all of it), with your own `anwyn-field-` classes. `useNudge` is in `internal/use-nudge.ts`.

```ts
interface FieldProps { label: string; hint?: ReactNode; error?: string | null; theme?: Theme }
interface TextAreaProps extends FieldProps, textarea props without children { minRows?: number /* 3 */; maxRows?: number /* 12, then it scrolls */; count?: boolean /* with maxLength */; labels?: { left: (n: number) => string } }
interface NumberFieldProps extends FieldProps, input props without type/value/defaultValue/onChange/min/max/step/prefix {
  value?: number | null; defaultValue?: number | null; onValueChange?: (value: number | null) => void;
  min?: number; max?: number; step?: number /* 1 */; format?: Intl.NumberFormatOptions; locale?: string;
  labels?: { less: string; more: string };
}
```
**TextArea.** Grows and shrinks with its text, smoothly (height 200 ms), the page never jumping; `field-sizing: content` where there is one, a measured height where not; also right when its value is set from outside, its width changes, or a form is reset. With `count`, a quiet number appears at the end of the hint's line only when under a fifth of `maxLength` is left, turning the error colour at none; said politely at 20, 10 and 0 left.
**NumberField.** A minus and a plus at the ends (44 px on touch), the number between, tabular. Holding a button repeats after 400 ms, faster over time. The number steps with a tiny roll: the old one slides 0.4em out as the new slides in (180 ms, up for more), only for buttons and keys, never while typing. Dragging sideways on the label or on an unfocused number changes it, one step for each 8 px, with shift ten; a plain press focuses the text. Typing takes any of the locale's own marks (`1.234,5`), pasted currency signs are dropped, Enter or leaving tidies it into `format` and holds it in min and max; nonsense goes back to the last number. Arrow keys step, with shift ten; PageUp and PageDown ten; Home and End go to min and max. `role="spinbutton"` with `aria-valuetext` as formatted, `inputmode="decimal"`. No floating dust: 0.1 + 0.2 is 0.3 (`step.ts`, pure). A wheel never changes it. A hidden input carries the plain number under `name`. `required` through `setCustomValidity`.
Demo: writing to the guest house: "Anything we should know?" (count), "Guests" 1 to 6, "Nights", "A deposit" in pounds.

---

# Form

Any form, handled well. **The one idea: a mistake is taken to its field, and sending is something you can see.** It wraps ordinary fields, ours or anyone's.

`import { Form, FormButton, FormStep } from "anwyn/form"; import "anwyn/form.css";`

```ts
type Errors = Readonly<Record<string, string | undefined>>;                 // by field name
interface FormProps extends form props without onSubmit/children {
  onSubmit: (data: FormData) => Promise<Errors | void> | Errors | void;     // errors from your server, or nothing: sent. Rejecting shows labels.failed.
  check?: (data: FormData) => Errors;                                       // your own rules, on top of the browser's
  children: ReactNode | ((state: { errors: Errors; status: "idle" | "sending" | "sent" | "failed" }) => ReactNode);
  sent?: ReactNode;                                                         // takes the form's place once it's sent
  remember?: string;                                                        // keeps what's typed in sessionStorage under this name until it's sent
  labels?: Partial<FormLabels>; theme?: Theme;
}
interface FormButtonProps extends button props {}                           // type submit; follows the form's status
interface FormStepProps extends fieldset props { title: string }           // two or more make it a form in steps
```
- `noValidate` on the form, and the browser's own rules asked by `checkValidity` and its own words (`validationMessage`). A field is judged when it's left after being changed, or on sending; once wrong, it's judged on every change, so the error goes the moment it's right.
- The function child gives `errors` for fields that show their own (our Input takes `error`). For a plain field that nobody shows an error for, Form does it: a `<p>` placed after the field, or after its label if it's inside one, with `aria-describedby` and `aria-invalid` (added and taken away with care: never break what was there). A field with its own is recognised by `aria-invalid="true"` after render.
- Sending with mistakes: the first wrong field scrolls to the middle and gets the focus, and one line above the button says "2 things to look at", each a button that goes to its field. Errors named after no field go in that line too.
- **FormButton**: its width glides (measured, 320 ms) as its words change: "Send", "Sending" with a small ring, then a tick draws itself and "Sent". Failed: back to "Try again", and the line above says why. It can't send twice. `children` are the words at rest.
- **Sent**: the form folds to the height of `sent`, which fades in; focus goes there; its height is animated from the old one (420 ms, house curve).
- **Steps**: one FormStep at a time, others kept mounted and `inert`/hidden so nothing typed is lost. Back and Next; Next judges only its own step. The next step arrives from the side it's on (32 px, 320 ms) and the height glides. "Step 2 of 3" is written, with a hairline that fills. An error in an earlier step takes you back there. Enter in a step means Next. The buttons and the count come from Form; FormButton belongs in the last step.
- **remember**: never passwords, files, hidden fields or `autocomplete="off"`/`cc-*`; restored after hydration by setting values the way React hears (native setter and an `input` event). Storage that throws is no trouble.
- Pure: `judge.ts` (merging errors, order by place in the form), `keep.ts` (what may be remembered). A nested Form isn't supported.
Demo: "Ask about a room" with our Input and Checkbox in it, plus one plain `<textarea>`, `onSubmit` waiting 900 ms, the address `full@example.com` always refused by "the server"; then a booking in three steps.

---

# Headline

Big words that arrive. **The one idea: each line rises from behind its own edge, in the reading order, once.** The effect every studio's site has, done right: real text, any width, no flash.

`import { Headline } from "anwyn/headline"; import "anwyn/headline.css";`

```ts
interface HeadlineProps extends HTML props { children: ReactNode; as?: "h1" | ... | "h6" | "p" | "div" /* h2 */; by?: "line" | "word" | "letter" /* line */; effect?: "rise" | "blur" | "ink" /* rise */; delay?: number /* s */; stagger?: number /* s; default 0.09, 0.04, 0.018 */; when?: "view" | "mount" /* view */; replay?: boolean; onArrive?: () => void; ref }
```
- Children keep working: strings, `<em>`, `<a>`, `<br>`, nested (see how `src/lit-text/` splits words and keeps them whole for screen readers and copying: same approach, your own code). Letters are split by `Intl.Segmenter` graphemes, and a word never breaks inside. In scripts that join or have no spaces (Arabic, Thai, Chinese), letters become words.
- Lines are found by measuring (`lines.ts`, pure: words' tops to lines), again when the width or the fonts change (`document.fonts.ready`, ResizeObserver) before it has arrived. After it has arrived the split is gone from layout: it's ordinary text that wraps anew at any width.
- **rise**: each line is masked by its own box, from 110% below with 3 degrees of turn at its start corner, 900 ms `cubic-bezier(0.16, 1, 0.3, 1)`. The mask leaves room for g, y and accents (no cut descenders, also at line-height 0.9). **blur**: from 12 px of blur and 0.3em below, 700 ms. **ink**: each piece from the quiet colour to full, a soft wipe in the reading direction, 800 ms.
- Decided on the server: hidden by CSS only when scripts run (`@media (scripting: enabled)`) and motion is welcome, and shown by a safety of 3 s in pure CSS if the script never comes. No shift of layout ever, no flash before hydration.
- Compositor only (WAAPI on transform, opacity, filter). `will-change` only while it runs. Reduced motion: simply there. Print and no scripts: there.
- `when="view"`: at 85% of the window; `replay` runs it again each time it comes back from below.
Demo: the guest house's opening words, very large, with a button to play again and a choice of effect and split; then a paragraph by word with a link in it.

---

# Peek

A list of work, each line a link. **The one idea: point at a line, and its picture comes to your hand.** It floats by the mouse with a little weight, and slides from one picture to the next as you go down the list. The project list of a good portfolio.

`import { Peek } from "anwyn/peek"; import "anwyn/peek.css";`

```ts
interface PeekItem { id: string; title: ReactNode; href?: string; onSelect?: () => void; image?: { src: string; alt?: string; width: number; height: number; srcSet?: string; sizes?: string }; media?: ReactNode /* instead of image: a video, say */; meta?: ReactNode /* at the end: "2025" */; note?: ReactNode /* quieter, by the title */ }
interface PeekProps extends div props without children { items; label?: string; as?: ElementType /* your link component, as in Button */; size?: string /* the picture's width, "18em" */; theme? }
```
- **The rows:** a `<ul>`, a hairline between, title large (1.75em, weight 500, tight), note and meta quiet. Pointed at: the title moves 0.5em in (320 ms) and the other rows go quiet (never under 4.5:1).
- **The picture:** one fixed frame in the top layer (`popover="manual"`), radius 0.75em, `pointer-events: none`, beside the pointer (offset 1.5em, flips near the window's edges, always whole in the window). It follows on a spring (`engine.ts`, `internal/loop.ts`; asleep at rest), tilting up to 5 degrees with its sideways speed. It opens from 0.9 and clear, 260 ms, and leaves in 160 ms.
- **From one to the next:** the pictures lie in one strip that slides up or down inside the frame, in the list's order, as far as it takes, 480 ms on the house curve and interruptible; the frame's height eases to the next picture's shape. A row without a picture folds the frame away.
- Pictures load when the list comes near the window (`internal/in-view.ts`, 400 px), never before; one that isn't loaded shows the quiet bed, one that fails counts as none.
- **By keyboard:** focus shows the picture at the row's end, not at the mouse. **By touch and under 40em:** no floating; each row shows its picture as a small thumb (4em, 4:3) at its start, simply there. Scrolling with a resting mouse moves on to the row beneath it.
- Reduced motion: it appears by the row's end and changes at once.
- The picture is decoration to a screen reader unless `alt` is given, and then it's in the row's link text.
Demo: the photographer's nine pieces of work, with places and years, using the sample photos.

---

# Gallery

A wall of photos in their own shapes. **The one idea: choose a kind, and the wall rearranges itself: nothing blinks, everything travels.**

`import { Gallery } from "anwyn/gallery"; import "anwyn/gallery.css";`

```ts
interface GalleryPhoto { id: string; src: string; alt: string; width: number; height: number; srcSet?: string; caption?: ReactNode; tags?: readonly string[] }
interface GalleryProps extends div props without children/onSelect { photos: readonly GalleryPhoto[]; layout?: "rows" | "columns" /* rows */; size?: number /* the row's height or the column's width aimed at, px: 260 */; gap?: number /* px: 12 */; filters?: boolean /* true when there are tags */; tag?: string; defaultTag?: string; onTagChange?: (tag: string) => void /* "" is all */; onSelect?: (photo: GalleryPhoto, index: number) => void; renderPhoto?: (photo, props: { className; style }) => ReactNode /* next/image */; labels?: Partial<GalleryLabels> /* all: "All", photos: (n) => "12 photos", open: (alt) */; theme? }
```
- **Layouts** (`pack.ts`, pure, node tested with exact boxes): rows are justified: every full row has the same height, close to `size`, exactly as wide as the wall; the last row isn't stretched beyond 1.25 of `size`. Columns: each photo goes to the shortest column; the order stays readable. Whole pixels, no gap drifting. A phone gets at least one or two to a row by the same rule.
- Before the script (server): a CSS flex wall with `flex-grow` by ratio, close to the final one, so nothing jumps much; then it's absolutely placed within the known height.
- **Filtering**: chips as a radio group in Tabs' manner, with counts. Photos that stay glide and resize (FLIP on `translate` and size through `scale` with the picture kept undistorted, or animate a clip; no stretched faces), 560 ms on the house curve, staggered by place up to 120 ms; those that leave shrink to 0.92 and fade in 200 ms; new ones do the reverse after 120 ms. Changing your mind midway goes on from where things are. The wall's height glides with them. View Transitions aren't used.
- Resizing the window: no animation, in one frame, at most once a frame.
- **Hover:** the photo grows 3% inside its frame and the caption rises from the lower edge on a soft shade; on touch captions are under the photo in quiet small type... only if `onSelect` isn't given; else on focus and hover alone.
- Loading: a quiet bed in the right shape, the picture fading in as it's decoded; `loading="lazy"`, the first row eager. A photo that fails shows its alt on the bed.
- With `onSelect` each is a button (works with our Lightbox; show it in the docs as code), otherwise a figure. Arrow keys go to the neighbour in space (`near.ts`, pure), one tab stop; Home and End.
- Says "5 photos" politely after filtering.
Demo: all the sample photos with tags (Water, Hills, House...), a switch between rows and columns, pressing one opens our Lightbox if its API allows it from outside, else skip that.

---

# Board

Cards in columns: to do, doing, done. **The one idea: you carry a card, and the board makes room.**

`import { Board } from "anwyn/board"; import "anwyn/board.css";`

```ts
interface BoardColumn<T> { id: string; title: string; cards: readonly T[]; limit?: number }
interface BoardProps<T> extends div props without children/onChange { columns: readonly BoardColumn<T>[]; onChange: (columns: BoardColumn<T>[], move: { card: string; from: string; to: string; index: number }) => void; keyOf: (card: T) => string; nameOf: (card: T) => string; children: (card: T) => ReactNode; label: string; onAdd?: (column: string) => void /* shows "Add" under a column */; empty?: ReactNode; words?: Partial<BoardWords>; theme? }
```
Read all of `src/sortable/` first: same feel and tone, in two directions. Your own code; the drag is by `translate`, with the maths pure (`landing.ts`: which column and place, from the card's middle).
- **Carrying:** with a mouse the whole card can be taken after 5 px (a click inside still clicks; links, buttons and fields inside keep theirs); by touch after a 220 ms hold, so scrolling stays scrolling, with `navigator.vibrate?.(8)`. The card lifts: 1.03, a soft shadow, leaning up to 4 degrees with its sideways speed (spring, `internal/loop.ts`). It's in a fixed layer above everything, so no column clips it.
- **Room:** a gap of its height opens where it would land, the others gliding (240 ms, interruptible); its old column closes up. The column under it deepens its bed. A column over its `limit` still takes it, and its count turns the error colour.
- **Letting go:** it flies to its place with the speed it had (critically damped, about 320 ms). Escape, or a drop outside, sends it home. If `onChange` doesn't change `columns`, it goes home too.
- Near the board's left and right edges it scrolls sideways, near a column's or the window's top and bottom, up or down; faster the nearer.
- **Keys:** each card is one tab stop with `aria-roledescription` from words; Space lifts it, arrows move it (left and right to the same place in the next column), Space or Enter drops it, Escape puts it back; every step is said politely ("Paint the gate, Doing, 2 of 4"). The focus stays on the card in its new column. Arrows without lifting go from card to card.
- **Looks:** columns 18em wide on a quiet bed, radius 1em; the title with its count in tabular figures; cards on paper (`--anwyn-board-paper`), radius 0.75em, a hairline of shadow. Overflowing sideways with `scroll-snap` (off while carrying); on a phone a column is 85% of the width, so the next one peeks in. Column titles stick at the top.
- Cards that change column from outside glide there as well (FLIP by key over the whole board).
- A thousand cards must drag at 60 fps: measure once on lifting, move only what changes.
Demo: getting the guest house ready for spring: To do, Doing, Done, nine cards, some with a small photo or a name, "Add" working.
