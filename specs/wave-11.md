# Wave 11: the inputs people hunt for

The second batch of what the owner asked for on 2026-12-24. Everything at the top of `specs/wave-10.md` holds, and these, learnt from that batch:

- In a test, never hand a DOM node to `assert.equal` inside `waitFor`: each failure prints the whole tree. Use `assert.ok`. Run every test with `--max-old-space-size=1500 --test-timeout=30000`.
- React mounts everything twice in development. A `close`, `toggle` or `blur` from the first mount arrives late: check the state of the thing itself before believing it. Try your piece in `<StrictMode>`.
- All of these hold a value, bar Scroll area. Each works in a plain `<form>` and in ours: sent, reset, required, a disabled `<fieldset>`, an error that is focused and described. Look like `src/input` and `src/fields`: the same height, label, hint and error, so they sit in one form as one family.

---

# Tag field

**The one idea: a tag is a thing in the line of your typing. The caret walks through tags as it does through letters, and what you paste is sorted out for you.**

`import { TagField } from "anwyn/tag-field"; import "anwyn/tag-field.css";`

```ts
interface TagFieldProps extends FieldProps, input props without value/defaultValue/onChange {
  value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void;
  max?: number; separators?: readonly string[] /* [",", "Enter"], and Tab when there's text */;
  /** Tidies a tag, or says what's wrong with it. */ check?: (tag: string) => string | { error: string };
  duplicates?: boolean /* false: the one already there gives a nod instead */;
  suggestions?: readonly string[]; name?: string /* one entry for each tag */; labels?: Partial<TagFieldLabels>;
}
```
- Pasting "a, b; c" or lines makes several tags, and what `check` refuses stays in the field as text, with the reason.
- Backspace in an empty field marks the last tag first, and removes it the second time. Arrows walk among the tags, Delete removes, Enter or F2 or a double press edits one in place.
- Removing closes the gap smoothly and announces it. The focus never falls to the page. Undo (Ctrl Z) brings back the last one removed.
- IME typing: Enter that ends a composition makes no tag.
Demo: who gets the breakfast list, as addresses, with one bad one to paste.

# Mentions

**The one idea: the list opens where you're typing, and the name becomes one thing that can't be half deleted.**

`import { MentionField } from "anwyn/mention-field"; import "anwyn/mention-field.css";`

```ts
interface MentionFieldProps extends FieldProps, textarea props without value/defaultValue/onChange {
  value?: string /* plain text, a mention as @[Name](id) */; defaultValue?: string;
  onValueChange?: (value: string, mentions: readonly { trigger: string; id: string; name: string }[]) => void;
  triggers: Record<string, readonly MentionOption[] | ((query: string, signal: AbortSignal) => Promise<readonly MentionOption[]>)>;
  minRows?: number; maxRows?: number; labels?: Partial<MentionFieldLabels>;
}
interface MentionOption { id: string; name: string; detail?: string; picture?: ReactNode }
```
- A real `<textarea>` with a painted layer beneath it, not `contenteditable`, so phones, spelling, undo and screen readers work as ever. The layer must never drift from the letters by a pixel: same font, wrapping, scrolling, zoom.
- The list is a listbox by `aria-activedescendant`, at the caret, in the top layer, above when there's no room below. Slow lists show what they had; a late answer to an old question is dropped; a failure says so and offers another go.
- Backspace into a name marks all of it, and takes it whole the second time. Typing in the middle of a name makes it plain words. Copy gives the plain name.
- An address such as `ana@example.com` opens nothing: the trigger counts only at the start or after a space or an opening bracket.
Demo: a note to the kitchen, with @ for people and # for rooms.

# Phone field

**The one idea: type or paste a number any way you like. It's written as that country writes it, and the caret stays where you put it.**

`import { PhoneField } from "anwyn/phone-field"; import "anwyn/phone-field.css";`

```ts
interface PhoneFieldProps extends FieldProps, input props without value/defaultValue/onChange/type {
  value?: string /* E.164, "+4478…" */; defaultValue?: string;
  onValueChange?: (value: string, about: { country: string; complete: boolean }) => void;
  country?: string /* to start with; else from the page's locale */; countries?: readonly string[]; favourites?: readonly string[];
  labels?: Partial<PhoneFieldLabels>;
}
```
- No library and no pretence: `countries.ts` holds the calling codes, and the spacing and lengths only for countries you can source from a published numbering plan or from Google's libphonenumber metadata. Say in a comment where it came from. Any other country gets its code and plain groups, and `complete` goes by the general limits of E.164. Say in the docs that it checks the length, not whether the number exists. Names come from `Intl.DisplayNames`.
- Pasting "+47 22 12 34 56" or "0047…" changes the country. The national 0 is dropped where that country drops it, and kept where it doesn't (Italy).
- The country button opens a searchable list, by name, code or number. No flag emoji: Windows doesn't draw them. Two letters in a small plate.
- `type="tel"`, `autocomplete="tel"`, and autofill works.
Demo: a guest's number, with three to paste.

# Masked field

**The one idea: the shape of what's wanted is there to be filled in, and you can still type, paste and correct as in any field.**

`import { MaskedField } from "anwyn/masked-field"; import "anwyn/masked-field.css";`

```ts
interface MaskedFieldProps extends FieldProps, input props without value/defaultValue/onChange {
  mask: string /* 9 digit, a letter, * either; the rest is itself; \\ escapes */ | ((plain: string) => string);
  value?: string /* only what was typed */; defaultValue?: string;
  onValueChange?: (plain: string, about: { shown: string; complete: boolean }) => void;
  guide?: boolean /* true: the unfilled rest, faint, after what's typed */; submit?: "plain" | "shown" /* plain */;
  labels?: Partial<MaskedFieldLabels>;
}
```
- The caret keeps its place among the characters typed, through any insertion, deletion, cut, paste, drop or undo. Fixed characters are stepped over, never deleted by themselves. `mask.ts`, pure, node tested hard.
- A character that doesn't fit is refused with a small nudge, not in silence.
- The guide is drawn behind and hidden from screen readers; what's wanted is said once, from the hint.
- iPhones and Androids insert whole words and don't tell which key: go by the `input` event, never by `keydown`.
Demo: a sort code, a booking reference (`aa-9999`) and an expiry date.

# Rating

**The one idea: slide along the stars and they fill beneath your finger; let go and it's given.**

`import { Rating } from "anwyn/rating"; import "anwyn/rating.css";`

```ts
interface RatingProps extends div props without onChange/defaultValue {
  value?: number | null; defaultValue?: number | null; onValueChange?: (value: number | null) => void;
  label: string; max?: number /* 5 */; half?: boolean /* false */; readOnly?: boolean /* shows any fraction, as an image with a name */;
  words?: readonly string[] /* "Poor" … "Wonderful", shown beside and said */; mark?: ReactElement /* an svg in place of the star */;
  name?: string; required?: boolean; disabled?: boolean; labels?: Partial<RatingLabels>; theme?: Theme;
}
```
- A radio group underneath, so it works without JavaScript and sends as one. Pressing the one that's given takes it back, and so does Delete.
- A finger can slide across; moving up or down scrolls the page instead. 44 px to hit, whatever the size drawn.
- Reads left to right, and the other way in right to left. Colour isn't the only sign: empty ones are outlines.
Demo: rate your stay, and beside it a read only 4.3.

# Toggle group

**The one idea: the mark slides to what you chose, and where several can be on, neighbours join into one.**

`import { ToggleGroup, Toggle } from "anwyn/toggle-group"; import "anwyn/toggle-group.css";`

```ts
type ToggleGroupProps = { label: string; options: readonly { value: string; label: ReactNode; name?: string /* when the label is an icon */; disabled?: boolean }[];
  size?: "small" | "medium"; fill?: boolean; name?: string; disabled?: boolean; theme?: Theme } & (
  | { many?: false; value?: string; defaultValue?: string; onValueChange?: (value: string) => void }
  | { many: true; value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void });
/** One button that is on or off. */ interface ToggleProps extends button props { pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (pressed: boolean) => void }
```
- One: radios, arrows choose. Many: a group of `aria-pressed` buttons, one tab stop, arrows walk, Space presses. A finger can slide the mark along in the one kind.
- Read `src/tabs` for how the mark moves. Never import it.
- When there's no room it scrolls sideways with its edges faded, and the chosen one is brought into view.
Demo: Day, Week, Month; and bold, italic, underline over a line of text.

# Scroll area

**The one idea: the browser's own scrolling, with a thin bar that is there when you want it, and edges that show there's more.**

`import { ScrollArea } from "anwyn/scroll-area"; import "anwyn/scroll-area.css";`

```ts
interface ScrollAreaProps extends div props { label?: string /* named and focusable when it scrolls */; axis?: "y" | "x" | "both" /* y */;
  bars?: "auto" | "always" | "hidden" /* auto: while scrolling, or with the mouse near */; fade?: boolean /* true */; stickToEnd?: boolean /* stays at the end as more arrives, unless you've scrolled up */; theme?: Theme }
```
- The native scroller does the scrolling, always. The bar is drawn over it, takes no room, can be dragged and its track pressed, grows when the mouse comes near. On a touch screen the phone's own bar is used, and nothing is drawn.
- Moves by a scroll timeline where there is one, else by one listener. No work when idle. Follows content and size as they change.
- It can be focused by keyboard only when there's something to scroll. Print shows everything. Forced colours show the browser's bar.
Demo: a long guest list, and a log that keeps arriving.
