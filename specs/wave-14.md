# Wave 14: AI apps, and small everyday things

Read `BUILD.md`. Then only your own section.

# Trace
**What an assistant did, step by step, while it does it. The one idea: one calm line that says what's happening now, and opens into the whole story.** `anwyn/trace`
`Trace { steps: readonly TraceStep[]; open?, defaultOpen?, onOpenChange?; onDecide?: (id: string, allow: boolean) => void | Promise<unknown>; label? }`, `TraceStep { id; title: ReactNode; state: "waiting" | "running" | "done" | "failed" | "asking"; text?: ReactNode (may still be growing); input?: unknown; output?: ReactNode; from?: Date; to?: Date }`
- Closed, the line rolls from step to step, with the time so far, and ends as "4 steps, 12 s". What's being read never moves; the line's height never changes. A step that asks opens it, and shows Allow and Don't, both within reach by key; a decision that rejects comes back and says so. Input as short, folded, readable data. New steps are announced sparingly.

# Sources
**The one idea: a small number in the text, and what it stands on, right there.** `anwyn/sources`
`Sources { items: readonly Source[]; children }` with `Cite { id | ids }` inside the text, and `SourceList`. `Source { id; title; href?; site?; text? /* the words quoted */; picture? }`
- Numbers follow the order in the text, and stay right while the text streams in. Hover, focus or press opens the source beside it; several go through by arrows. Pointing at a number lights its row in the list, and the other way round. An unknown id is a quiet mark, not a crash. Copying the text leaves the numbers out.

# Questions
**The one idea: answer by pressing or typing a number, one thing at a time, and go back without losing any.** `anwyn/questions`
`Questions { items: readonly { id; title; text?; options: readonly { value; label; text? }[]; many?: boolean; other?: boolean /* own words */; optional?: boolean }[]; onDone: (answers: Record<string, string[]>) => void | Promise<unknown>; onSkip? }`
- Keys 1 to 9 choose, Enter goes on, Backspace in an empty place goes back. The card glides to its new height. At the end a short summary, each line of which can be changed. Real radios and checkboxes. A rejected `onDone` keeps everything.

# Time picker
**The one idea: type it any way, or turn it with a finger.** `anwyn/time-picker`
`TimePicker { label; value?, defaultValue?, onValueChange? /* "14:30" */; min?, max?, step? /* minutes, 5 */; hour12? /* from locale */; locale?; name?, required?, disabled?, hint?, error? }`
- Reads "2.30pm", "1430", "half 2" is not needed, "9", "noon". The list opens at the time nearest now or the value; on a phone two wheels with weight. Same look and form behaviour as `src/input`; look at `src/date-picker` too.

# Confirm
**The one idea: `if (await confirm({ title: "Delete the loft?" }))`.** `anwyn/confirm`
`<Confirmer />` once, and `confirm(options): Promise<boolean>`; `{ title; text?; action?: string; cancel?: string; danger?: boolean; type?: string /* a word to be typed first */; onConfirm?: () => Promise<unknown> /* stays open, busy, and says why if it rejects */ }`
- It grows from what was last pressed (`internal/use-last-press`). Focus starts on the safe answer when `danger`. Escape is no. One at a time; others wait. On a phone it's within reach of a thumb. Look at `src/dialog` and `src/toast`.

# Empty state
**The one idea: an empty place that shows what will be there.** `anwyn/empty`
`Empty { title; text?; action?; picture?: "list" | "photos" | "messages" | "search" | "chart" | ReactNode; }`
- Pictures drawn in SVG with the text's colour, a small movement once as it comes in. When `title` changes (from "Nothing yet" to "Nothing for 'loft'"), it changes in place. Not announced unless it takes the place of results (`live`).

# Copy button
**The one idea: you see that it was copied, and what.** `anwyn/copy`
`Copy { value: string | (() => string | Promise<string>); children?; shows?: boolean /* the value beside it, the middle cut */; }`
- The sheet slides and becomes a tick, without changing width. Works without the clipboard API, and in Safari with a promise; when it fails it selects the text and says so.

# Loader
**The one idea: waiting that knows how long it has been.** `anwyn/loader`
`Loader { kind?: "ring" | "dots" | "leaf" | "line"; size?; label?; after?: number /* ms before it shows, 300 */; late?: { after: number; text: ReactNode }[] /* "Still working…" */ }`
- CSS only motion, still under reduced motion but changing (a slow fade). Never flashes for quick work.

# Stat
**The one idea: a figure with its story: what it was, which way it went, and whether that's good.** `anwyn/stat`
`Stat { label; value: number; format?: Intl.NumberFormatOptions; was?: number; better?: "up" | "down"; line?: readonly number[] /* small line behind */; note? }`, `StatGroup`
- Up or down is said in words and by shape, not by colour alone. The number rolls when it changes, as in `src/counter` (don't import it; ask for a shared helper).

# QR code
**The one idea: a code that's always readable, whatever you do to its looks.** `anwyn/qr`
`QR { value: string; level?: "L" | "M" | "Q" | "H"; shape?: "square" | "round"; colour?, ground?; picture?: string /* in the middle; raises the level */; label? }`, `toSVG(props): string`
- Our own small encoder (byte, number and letter modes, versions 1 to 40), node tested against known codes. It warns in development when the contrast or the picture would make it unreadable. One SVG path.
