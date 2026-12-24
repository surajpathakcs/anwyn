# Wave 12: the big tools

The third batch of what the owner asked for on 2026-12-24. Everything at the top of `specs/wave-10.md` and `specs/wave-11.md` holds, and these, learnt from the reviews of those batches:

- **Focus never falls to the page.** Whenever something focused is removed, replaced or moved, say where the focus goes, and test it.
- **Start each step from where things rest,** not from where they're drawn halfway through a glide. Press keys faster than your motion.
- **Whatever the app returns may throw, reject, never settle, or refuse.** Each has to end somewhere sensible.
- **Swap the data under it:** as many items but others, fewer, none, while something is held or moving.
- **Too much for its place** must still be reachable with a plain mouse, a finger and the keyboard.
- **Nothing that does nothing may look pressable,** and nothing is announced that didn't happen.
- Save changes across files in an order that always compiles: everyone's docs page runs on your source.

These are large. Get the one idea and the core right before the list of features, and leave out what you can't do well; say what you left out.

---

# Data grid

**The one idea: a spreadsheet's hands on your own data. Select, type, paste, fill and undo work as in any spreadsheet, and each save is shown where it happens.**

`import { DataGrid } from "anwyn/data-grid"; import "anwyn/data-grid.css";`

```ts
interface GridColumn<Row> { id: string; header: string; value?: (row: Row) => GridValue; kind?: "text" | "number" | "date" | "choice" | "check" /* text */;
  options?: readonly { value: string; label: string }[]; format?: (value: GridValue, row: Row) => ReactNode; editable?: boolean | ((row: Row) => boolean);
  check?: (value: GridValue, row: Row) => string | undefined; width?: number; pinned?: boolean; align?: "start" | "end" }
interface DataGridProps<Row> extends div props without children {
  label: string; columns: readonly GridColumn<Row>[]; rows: readonly Row[]; keyOf: (row: Row) => string;
  /** Called with every change of one act (a paste is one act). A promise: shown as saving, and put back if it rejects. */
  onChange?: (changes: readonly { key: string; column: string; from: GridValue; to: GridValue }[]) => void | Promise<unknown>;
  onWidthsChange?: (widths: Record<string, number>) => void; empty?: ReactNode; labels?: Partial<DataGridLabels>; theme?: Theme }
```

- `role="grid"`, one tab stop, `aria-rowcount`, `aria-colcount` and indexes. Only the rows in view and a few more are in the page: 50,000 rows scroll at the screen's pace. Measure it and say on what.
- Arrows, Shift with them, Ctrl or Cmd to the edge of the data, Home, End, Page keys, Ctrl A, Tab and Enter through a selection. Typing replaces, F2 or Enter edits, Escape puts back. The mouse selects by drag, scrolling at the edges; a finger scrolls, taps select, and two handles stretch the selection.
- Copy and paste as tab separated text and HTML, to and from Excel, Sheets and Numbers. One value pasted on a selection fills it. What can't be read is refused by cell, with the reason, and the rest goes in. Fill by the corner handle: repeats, or goes on with a clear series of numbers or dates.
- Undo and redo, by act, for what was saved too (it calls `onChange` with the reverse).
- While a change is saving its cell has a quiet mark; refused, it goes back and says why, and stays selected. A row that changes from outside shows it by a short glow, and never moves the selection or overwrites what's being typed.
- Pinned first column and header. Widths by dragging, by key, and by double press to fit. Below 480 px it's still a grid that scrolls both ways, with the first column pinned narrower.
- Sorting and filtering are the app's: it hands over the rows. Don't build them in.
  Demo: the guest house's rates, by room and month, some computed and not editable, one that the server refuses.

# Rich text editor

**The one idea: it writes clean text you can keep. What goes in from Word, Google Docs or a web page comes out as the few things you allow.**

`import { Editor } from "anwyn/editor"; import "anwyn/editor.css";`

```ts
interface EditorProps extends div props without onChange/defaultValue/children { label: string; value?: string; defaultValue?: string; onValueChange?: (html: string) => void;
  allow?: readonly EditorMark[] /* "bold" | "italic" | "underline" | "strike" | "code" | "link" | "heading" | "bullets" | "numbers" | "quote" | "codeblock"; all */;
  placeholder?: string; tools?: "top" | "bubble" | "none" /* top; bubble: over a selection */; name?: string; required?: boolean; disabled?: boolean; readOnly?: boolean; maxLength?: number;
  hint?: ReactNode; error?: string | null; labels?: Partial<EditorLabels>; theme?: Theme }
```

- Our own small model, not the browser's `execCommand`, and no library: a tree of blocks and marked text in `model.ts`, pure and node tested hard; `beforeinput` turned into changes of it; the page drawn from it; the selection kept through it. During IME composition the browser types and the model reads it afterwards. If you find that a sound editor can't be made this way within reason, stop and say so rather than ship a weak one.
- The HTML given out is the least possible (`p h2 h3 strong em u s code pre a ul ol li blockquote br`), the same whatever browser made it. HTML given in or pasted goes through the same sieve, parsed by `DOMParser` in an inert document; no script, style, handler or `javascript:` address ever gets through. Test with a list of known attacks.
- Markdown as you type: `# `, `- `, `1. `, `> `, `**bold**`, `` `code` ``; the first undo takes back only the change of form. Ctrl B, I, U, K, Z, Shift Z. Tab in a list goes in, Shift Tab out; elsewhere Tab leaves the field.
- Links: select, Ctrl K, type or paste; pasting an address on selected words links them. A link under the caret shows where it goes, with edit and remove.
- The tools are one toolbar, one tab stop, arrows walk, `aria-pressed` follows the caret. On a phone it stays above the keyboard.
  Demo: a letter to guests, with a pasted Word sample to try.

# Filters

**The one idea: a filter reads as a sentence you can press: "Room is Loft or Garden". Every word of it opens what can go there.**

`import { Filters } from "anwyn/filters"; import "anwyn/filters.css";`

```ts
type FilterField = { id: string; label: string; icon?: ReactNode } & ({ kind: "choice"; options: readonly { value: string; label: string; count?: number }[] | ((query: string, signal: AbortSignal) => Promise<…>) }
  | { kind: "text" } | { kind: "number"; unit?: string } | { kind: "date" } | { kind: "yes" });
interface Filter { id: string; field: string; is: FilterVerb; value: string | number | readonly string[] | readonly [string, string] | null }
interface FiltersProps extends div props without onChange { fields: readonly FilterField[]; value?: readonly Filter[]; defaultValue?: readonly Filter[]; onValueChange?: (value: Filter[]) => void;
  search?: boolean /* a plain search box first in the row */; labels?: Partial<FiltersLabels>; theme?: Theme }
/** Does a row pass? For filtering in the page. */ function matches<Row>(row: Row, filters: readonly Filter[], valueOf?: (row: Row, field: string) => unknown): boolean;
/** For the address bar, and back. */ function toSearchParams(filters): URLSearchParams; function fromSearchParams(params, fields): Filter[];
```

- "Add filter" opens one list that is searched by typing: field, then verb if there's more than one worth choosing, then value, without closing in between. Typing "loft" at the start finds the value itself and offers "Room is Loft".
- Each is a group of small buttons in one line; Backspace at the end of the row marks the last, then removes it. Removing closes the gap smoothly, and the focus goes to its neighbour. "Clear" when there are two or more, with an undo.
- On a phone the row scrolls sideways, and each opens a sheet from below.
  Demo: over a short list of bookings that follows as you filter.

# Notification centre

**The one idea: new things wait for you. What you're reading never moves, and what you've dealt with leaves by a flick.**

`import { Notifications } from "anwyn/notifications"; import "anwyn/notifications.css";`

```ts
interface Notice { id: string; title: ReactNode; text?: ReactNode; at: string | Date; read?: boolean; group?: string /* the same thread: stacked under the newest */; picture?: ReactNode; href?: string; action?: ReactNode }
interface NotificationsProps extends div props { items: readonly Notice[]; onRead?: (ids: string[]) => void | Promise<unknown>; onRemove?: (ids: string[]) => void | Promise<unknown>;
  onMore?: () => Promise<unknown>; more?: boolean; filter?: boolean /* All and Unread */; empty?: ReactNode; labels?: Partial<NotificationsLabels>; theme?: Theme }
/** The bell: the count rolls, and it nods once when something new comes. */ interface BellProps extends button props { count: number; max?: number /* 99 */ }
```

- The list alone, to be put in our Popover, a sidebar or a page. New ones that come while you've scrolled down, or are pointing at the list, wait behind "2 new"; pressing it brings them in and scrolls up.
- By day: Today, Yesterday, then dates. Times are kept fresh, once a minute, and only while in view; the exact time in `title` and in `<time>`.
- A row is read when it's opened, or by its dot, never merely by being seen. "Mark all read". Swipe or Delete removes, with an undo in its place for a few seconds; a promise that rejects brings it back and says so.
- One feed for screen readers (`role="feed"`), and new ones are announced as a count, at most once every few seconds.
  Demo: the guest house's day, with a button that lets something happen.
