# Wave 9: Tree, Embed, a Board you can write on, and two demos

Asked for by the owner on 2026-12-24. One agent for each part. For the two new pieces everything in `specs/wave-4.md` holds, with the changes at the top of `specs/wave-7.md`. The other three change what exists: touch only the files named.

---

# Tree

Files and folders. **The one idea: a folder opens like a drawer, and what's inside slides out from under it.** For docs, a project's structure, a file picker, settings in sections.

`import { Tree } from "anwyn/tree"; import "anwyn/tree.css";`

```ts
interface TreeItem { id: string; name: string; items?: readonly TreeItem[] /* a folder, even when empty */; icon?: ReactNode; note?: ReactNode /* quiet, at the end: "new", "4 KB" */; href?: string; disabled?: boolean }
interface TreeMove { item: string; from: string | null; to: string | null /* a folder's id, null for the top */; index: number }
interface TreeProps extends div props without children/onSelect {
  items: readonly TreeItem[]; label: string;
  open?: readonly string[]; defaultOpen?: readonly string[] | "all"; onOpenChange?: (open: string[]) => void;
  selected?: string | null; defaultSelected?: string | null; onSelect?: (item: TreeItem) => void;
  onMove?: (items: TreeItem[], move: TreeMove) => void;   // makes it draggable; leave items as they were and it goes home
  onLoad?: (item: TreeItem) => Promise<void>;             // a folder without its items yet: called on first opening, a quiet ring meanwhile
  as?: ElementType; labels?: Partial<TreeLabels>; theme?: Theme;
}
```
- **Looks:** rows of 2em (44 px on touch), indent 1.25em, a hairline down each open folder under its icon, the current branch's line in ink. Own icons, thin, 1.5 stroke: a folder that visibly opens (its front tips forward, 220 ms) and a plain sheet whose corner mark differs for code, text, image and data by extension (`kinds.ts`, pure; monochrome, no brand colours). One bed glides to the selected row, a quieter one follows the mouse (`internal/highlight.ts`).
- **Opening:** the children's height 0 to auto by grid rows, 260 ms, the rows sliding 0.5em down from under the folder; deep trees open only one level at a time. Closed children are `inert`.
- **Keys**, the ARIA tree pattern: one tab stop; Up and Down through what's showing, Right opens then goes in, Left closes then goes out, Home, End, typing a name's first letters, `*` opens all beside it, Enter or Space selects. RTL turns Left and Right.
- **Dragging** (with `onMove`): lift after 5 px by mouse, after a 220 ms hold by finger; a line shows where it would land and a folder lights up to take it; resting 600 ms on a closed folder opens it; never into itself. By keys: Ctrl or Cmd with the arrows moves it among its siblings, out of or into a folder. All moves are said. Pure tree maths in `move.ts`, node tested (moving inside one folder, into, out of, to the top, into itself refused).
- `role="tree"`, `treeitem`, `group`, `aria-level`, `aria-expanded`, `aria-selected`. 1,000 rows open must still feel quick: no state on hover, rows memoised.
- Rough: one file, an empty folder ("Empty", quiet), a 60-letter name (cut in the middle so the extension stays), eight levels deep at 320 px (the indent shrinks).
Demo: the guest house's website as files (rooms, photos, a few pages), movable, with the chosen file's name beside it.

---

# Embed

A film from YouTube or Vimeo. **The one idea: until you press play, nothing of theirs is on your page.** A normal embed loads over a megabyte and sets cookies before anyone has pressed it. Then it opens as `Video` does: the picture grows into the player and folds back.

`import { Embed } from "anwyn/embed"; import "anwyn/embed.css";`

```ts
interface EmbedProps extends figure props without children/title {
  src: string;          // any YouTube or Vimeo address, or theirs to embed; `t=` and `start=` are kept
  title: string;
  poster?: string;      // your picture. Without it, theirs is asked for (YouTube only) and the docs say so
  duration?: number; ratio?: string /* "16 / 9" */; open?: "grow" | "inline" /* "grow" */;
  start?: number; params?: Readonly<Record<string, string>> /* passed on to the player */;
  labels?: Partial<EmbedLabels>; theme?: Theme;
}
```
- `address.ts`, pure and node tested: `youtube.com/watch?v=`, `youtu.be/`, `/shorts/` (ratio 9 / 16 unless given), `/embed/`, `/live/`, `youtube-nocookie.com`; `vimeo.com/123`, `vimeo.com/123/hash`, `player.vimeo.com/video/123?h=`. Hosts are matched exactly, ids by a strict pattern, everything is encoded: nothing from `src` reaches the frame unchecked. Anything else: `warnOnce` and a plain link in the picture's place.
- The frame is always `https://www.youtube-nocookie.com/embed/ID` or `https://player.vimeo.com/video/ID?dnt=1`, with `autoplay=1`, `playsinline=1`, `title`, `allow="autoplay; fullscreen; picture-in-picture; encrypted-media"`, `allowfullscreen` and `referrerpolicy="strict-origin-when-cross-origin"` (YouTube refuses to play without a referrer: error 153). Pointing at or focusing the picture adds `preconnect` once.
- **Looks and movement at rest and opening:** exactly `src/video/`'s still picture, glass button and growing (read still.tsx, cinema.tsx, pull.ts, video.css and `internal/grow.ts`, `box.ts`, `scroll-lock.ts`, `focus-back.ts`). The poster covers the frame until it has loaded, then fades. Our own chrome is only a title and a close button above the film; their controls are left alone.
- **Folding back:** Close, Escape, a press outside. The film stops (the frame is removed). By `postMessage` (no script of theirs; `talk.ts`, checks `event.origin` and `event.source`) it hears the time, so pressed again it carries on from there; at the end it folds back by itself. If it never answers, it still works.
- No scripts, or print: the picture is a link to the film.
- Tests never touch the network: the browser test answers both hosts with `page.route` and a small page that posts the same messages.
Demo: one film in "grow", one "inline" beside it. Use Blender's open films, which are free to share: Big Buck Bunny on YouTube (`aqz-KE-bpKQ`) and Sintel on YouTube (`eRsGyueVLvQ`), with posters from our own sample photographs and a line saying so.

---

# A Board you can write on

Board moves cards but can't make or open one. Files: `packages/anwyn/src/board/`, its stage and browser test, `apps/docs/app/(docs)/board/`, and Board's section in the README.

```ts
onWrite?: (text: string, column: string) => void;   // "Add" opens a card to write on
onOpen?: (card: T) => void;                          // a press on a card, or Enter
```
- **Writing:** with `onWrite`, Add turns into an empty card at the foot of the column, in place, with a growing text field (up to 6 lines). Enter keeps it and leaves a fresh one for the next; Shift with Enter makes a line; Escape or leaving it empty closes it and gives the focus back to Add; leaving it with words in keeps them as a card. Pasting several lines makes one card for each, up to 50. Nothing is written while an input method is composing. The new card rises in (the flights already do that) and the column scrolls to it. New words: `write` ("What needs doing?"), `added` (said politely).
- `onAdd` stays as it is, for opening something of your own; `onWrite` wins if both are given.
- **Opening:** a press that didn't become a drag and wasn't on something inside the card. Enter opens when it isn't lifted; Space still lifts. The help sentence says so only when `onOpen` is given. Cards show a pointer cursor only then.
- **Demo:** written cards really appear; pressing a card opens our `Dialog` with `Input`, `TextArea` (`anwyn/fields`), who does it, and Save and Remove. The state and verbs in their own file. Everything lives in the page: say so in one line.
- **Docs, a new part "Saving it":** Board draws and moves; where cards are kept is yours. One example with `fetch`: change at once, put it back and say so if the server refuses. One line on databases: keep a column id and a position for each card. Also say what it isn't: people, comments and due dates are drawn by you in `children`.
- Tests, DOM and browser, for each point above.

---

# Approach's playground

Files: `apps/docs/components/playground/` (one new control), `apps/docs/app/frames/approach/` (new), `apps/docs/app/(docs)/approach/`.

- A new control kind `picture`: small thumbnails of a few sample photographs, and "Your own" which opens a file (images only, kept in the browser by an object URL, revoked when replaced or left; never uploaded: say so beside it). Drag and drop onto it works too. In the code it prints as `/your-photo.jpg`. Tested in `code.test.ts`.
- Approach takes the whole window, so the live piece sits in a frame: `/frames/approach`, same origin, which takes its settings by `postMessage` with the origin checked (as `frames/page-transition/sample-site.tsx`), and answers when it's ready so the first settings aren't lost. The frame scrolls by itself, 16 / 10 and at least 30rem high, rounded. Changing words or the picture keeps its scroll place, so one sees the change where one is. A "Play" button scrolls it slowly through (4 s; not with reduced motion: then it isn't there), and "Full screen" opens the frame in its own tab with the same settings (in the address, except a picture of your own).
- Controls: title (text), words (text), link (text), picture, width of the photo at the start, corners, length, shade. The words in the frame are plain text, never HTML.
- The demo at the top of the page stays.

---

# Sidebar, full screen

Files: `apps/docs/app/frames/sidebar/` (new), `apps/docs/app/(docs)/sidebar/`.

- `/frames/sidebar`: a whole small app in the window, the guest house's back office, using `Sidebar` as a real one does (not contained: sticky, the window's height, a drawer on a phone, `remember`, Ctrl with B). Each entry shows its own short but believable page from one data file (Today, Arrivals, Departures, Calendar, Guests, four rooms, Messages, Photos), changed without loading; at least Today and Guests use other pieces (Table, Activity or Chart), the rest are plain. A small button at the top folds the menu, and the theme switch works. `noindex`.
- On the docs page, under the demo: a quiet link "Open it full screen", in a new tab, named so for screen readers.
- It must hold up at 320, 768 and 1440 px.
