# Code

A block of code that is pleasant to read, and shows what changed when it changes. For docs, blogs, changelogs and developer portfolios. Status: **approved by the owner, 2026-12-23. Built.**

The one idea: **code moves like something you edited.** Go from step 1 to step 2 and the lines that stayed glide to their new places, the ones that left fade, and the new ones arrive in the gaps.

## Who uses it, and for what

- A docs page: one file, a name, a copy button.
- A tutorial: the same file growing step by step.
- "npm / pnpm / yarn" or "React / CSS" tabs above one block.
- A changelog: lines added and removed.

## What we already have

- `apps/docs/components/doc/text.tsx` has a plain `Code`, and section pages show long files with it. This piece replaces it everywhere: 44 pages of real use before release.
- **Tabs** marks its choice with a gliding pill. A piece can't import another (CONVENTIONS §2), so move Tabs' `use-mark.ts` and `keys.ts` to `internal/` and share them. (`internal/highlight.ts` only glides up and down lists.)
- **Button** turns a promise into a tick. Copy here is one small icon button; it borrows the timing, not the code.
- **Reading line, Compare, Develop**: no overlap.

## API

```tsx
<Code code={source} lang="tsx" name="hero.tsx" />

<Code files={[
  { name: "hero.tsx", code: hero },
  { name: "hero.css", code: css },
]} />

<Code code={steps[step]} lang="tsx" focus="4-7" />
```

| Prop | Type | Default | |
|---|---|---|---|
| `code` | `string` | | The text. Leading and trailing blank lines are dropped. |
| `lang` | `CodeLang` | from `name`, else `"text"` | `tsx ts jsx js css html json bash diff text` |
| `name` | `string` | | A file name above the code. |
| `files` | `CodeFile[]` | | Several files as tabs, instead of `code`, `lang` and `name`. |
| `file` / `defaultFile` / `onFileChange` | `string` | the first | The open file's name. |
| `focus` | `string` | | Lines to look at, such as `"2, 5-8"`. The rest go quiet. |
| `numbers` | `boolean` | `false` | Line numbers. Never copied, never read aloud. |
| `lines` | `number` | | Fold after this many, with a "Show all 84 lines" button. |
| `wrap` | `boolean` | `false` | Wrap long lines instead of scrolling sideways. |
| `tokens` | `CodeToken[][]` | | Your own highlighting, from Shiki or a server, for a language we don't know. |
| `labels` | `Partial<CodeLabels>` | English | Copy, Copied, Show all, Show less. |
| `theme` | `Theme` | `"auto"` | |

The rest goes to the root `<figure>`.

**Highlighting is our own**, because pieces have no dependencies and Shiki is far too large to ship to a visitor. A small scanner per family of languages (script, css, markup, json, shell) that knows comments, strings, keywords, numbers, names of functions, tags and attributes. It runs on the server, so the first paint is coloured. It must never lose or change a character: joining its tokens gives back the text exactly. Being wrong costs a colour and nothing else. Budget: 3.5 KB compressed for all of them. Anyone who needs more passes `tokens`.

## How it looks

- Paper, not a black terminal: the page's own background, one hairline, generous line height (1.7), the user's mono font.
- Quiet colour. Ink for names, weight for keywords, grey for comments and punctuation, and **one** muted accent for strings. No rainbow. Every colour is a variable, so a brand can have its rainbow.
- The bar holds the name or the tabs, and copy. Without a name there is no bar, and copy sits in the corner, always visible on touch and to the keyboard.
- Focused lines keep their ink and the others drop to 40%. No yellow stripe. In a `diff`, added and removed lines have a faint bed and a real `+` or `-`.
- A long line scrolls under a soft edge that is there only while there is more.

## How it moves

1. **Changing code.** Match lines between old and new (longest common subsequence, exact text first, then the same text with other indentation). Lines that stayed move from where they are now: 420 ms, house curve. New lines fade in after them, 60 ms later, from 4 px below. Lines that left are gone in 140 ms. The block's height follows on the same curve.
2. **Interrupting.** Change again halfway and every line starts from where it is on screen, never from the start or end of the last move.
3. **More than 400 lines, or fewer than a third in common:** a plain cross-fade. Sliding everything explains nothing.
4. **Copy.** The icon becomes a tick by drawing it, and goes back after 1.6 s. Copy again during that and the time starts over. If the browser refuses, the code is selected instead, and the label says so.
5. **Tabs.** The pill glides. Between files the code cross-fades: they aren't edits of each other.
6. **Fold.** It opens downwards from the fold, and closing keeps the button where the pointer is.
7. **Still state (reduced motion):** all of it at once, with no movement.

Is it still pleasant the 50th time? Only a change of code moves. Reading, scrolling and pointing never do.

## Accessible

- `<figure>` with the name as its `<figcaption>`; `<pre><code>` with real text, selectable across lines, and copied exactly as given.
- The scroller takes focus only while it does scroll, and is then named after the file.
- Lines leaving are `aria-hidden` and can't be selected. Colour never carries meaning alone (`+` and `-` are text).
- A polite live region says "Copied", and nothing when code changes: whoever changed it knows.
- Text at 4.5:1 in both schemes, comments and unfocused lines on focus included.

## Files

```
code/
  index.ts  types.ts  code.css
  code.tsx           props in, markup out
  bar.tsx            name or tabs, and copy
  use-copy.ts        copy, tick, refusal
  use-moves.ts       measures lines before and after, and runs the move
  match.ts           old lines to new ones                     (pure)
  ranges.ts          "2, 5-8" to line numbers                  (pure)
  scan/index.ts      text and language to lines of tokens      (pure)
  scan/{script,css,markup,json,shell}.ts                       (pure)
```

Server-safe: `scan` has no React and no DOM, so a server component can colour the code and send no scanner. If that proves awkward with a single client entry, export it as `anwyn/code/scan` and say so here.

## Edge cases

Empty code (an empty block one line high, copy disabled). One line. A 5,000-character line. Windows line endings. Tabs (`tab-size: 2`, a variable). Emoji and right-to-left text in strings (the block is always `dir="ltr"`). An unterminated string or comment. An unknown `lang` (plain text, warned about once in development). `focus` past the end. Two files with one name. A container hidden while the code changes: no move, just the new code.

## Performance

Scan once per text (memoised): under 5 ms for 1,000 lines. Moves use transforms only, at most the lines in view, through the Web Animations API, so nothing runs per frame in script and nothing runs at rest.

## Tests

- Node: every scanner gives back the exact text for a set of nasty samples (template strings inside template strings, JSX text with apostrophes, regex or division, nested comments, heredocs); `match` on inserts, deletes, moves, repeated lines and indentation; `ranges` on nonsense.
- SSR: coloured, real text, the same twice.
- DOM: tabs by keyboard, copy, refused copy, fold, labels, clean unmount.
- Browser: a step glides and lands; interrupted halfway it doesn't jump; selecting and copying across lines gives the exact text; nothing moves with reduced motion; no sideways page scroll at 360 px.

## Demo

One file that grows in four steps ("a button", "it's a link", "it knows it's busy", "it says so"), with the steps as a small switch above it: it shows the idea in one press. Under it: an install line with npm, pnpm and yarn, and a diff.

## Left out on purpose

Editing, running code, collapsing by function, minimaps, a theme gallery, and every other language: that is what `tokens` is for.

## Built (2026-12-23)

As above, with these differences:

- The highlighter is 3.4 KB, not 3 KB: the rest is what tells JSX, generics and regular expressions apart.
- Known: a capitalised JSX tag whose text starts with "(" is read as a type parameter. Only its colours suffer.
- The demo has three steps. The long file is shown under "Long files" instead.
