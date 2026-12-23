# Video

A film on a page: a still picture with a play button that opens into a player, and folds back when it's over. For portfolios, case studies and landing pages. Status: **approved by the owner, 2026-12-23. Built.**

The one idea: **the picture is the player.** Press it and that same picture grows from its place into the middle of the screen, already playing. Close it and it goes back to where it was, showing the frame you stopped at.

## Who uses it, and for what

- A landing page: "Watch the film", two minutes, with sound.
- A portfolio: a screen recording of a project, inside a case study.
- A course or docs page: a longer film with chapters and captions, played in place.

Not for silent loops behind a hero. A plain `<video autoplay muted loop>` does that already.

## What we already have

- **Lightbox** grows a photograph from its place. Its way of opening, scroll lock and return of focus are the same problem, so what both need moves to `internal/`. Lightbox itself stays for pictures.
- **Slider** can't be the timeline: a timeline shows what's loaded, chapters and previews, and follows time. It borrows Slider's keys and touch handling.
- **Tooltip** draws nothing here. The preview is part of the timeline.

## API

```tsx
<Video src="/film.mp4" poster="/film.jpg" title="A day on the coast" />

<Video
  src="/course.mp4"
  poster="/course.jpg"
  title="Lesson 1"
  open="inline"
  chapters={[
    { at: 0, title: "The idea" },
    { at: 48, title: "First sketch" },
  ]}
  captions={[{ src: "/course.en.vtt", lang: "en", label: "English" }]}
/>
```

| Prop | Type | Default | |
|---|---|---|---|
| `src` | `string \| VideoSource[]` | | A file, or several formats of one. |
| `poster` | `string` | | The still picture. |
| `title` | `string` | | Shown while it plays, and read out. Required. |
| `duration` | `number` | from the file | In seconds, to show the length before anything is loaded. |
| `ratio` | `string` | `"16 / 9"` | Keeps its place before it loads. |
| `open` | `"grow" \| "inline"` | `"grow"` | Opens into the middle of the screen, or plays where it is. |
| `chapters` | `VideoChapter[]` | | `{ at, title }`. Gaps in the timeline, and their names in the preview. |
| `captions` | `VideoCaptions[]` | | `{ src, lang, label }`, as WebVTT. |
| `previews` | `boolean` | `true` | Shows the frame under the pointer on the timeline. |
| `labels` | `Partial<VideoLabels>` | English | |
| `theme` | `Theme` | `"auto"` | The still picture's edge and focus ring. Over the film, controls are always light on dark. |

The rest goes to the root `<figure>`. `ref` gives the `<video>`, so anything else the browser can do is one call away.

## How it looks

- **At rest:** the picture, a round button of clear glass in its lower left corner, and the length beside it ("2:14"). No big triangle in the middle covering the photograph.
- **Playing:** the film, edge to edge. Along the bottom, over a soft shade: play, time, timeline, sound, captions, full screen. One row, thin icons, tabular figures.
- **The timeline** is a 3 px line that grows to 6 px under the pointer. Chapters are gaps in it. What's loaded is a lighter tone. No coloured progress bar: white on the film.
- **The preview** is a small frame above the line, with the time and the chapter's name.
- On a phone: play, time, timeline, full screen. The rest goes in a row above it. Every target is 44 px.

## How it moves

1. **Opening.** The picture grows from its place, 520 ms, on the house curve. The page behind darkens. It starts playing at the press, not after the movement, so sound and picture never wait for each other. When the first frame is ready the picture fades into it.
2. **Closing.** It goes back from wherever it is, holding its last frame. Dragging it down on a phone closes it too, at the speed it was thrown. Pressed again, it carries on from that moment.
3. **Play and pause.** The triangle folds into two bars. Pressing the film itself does the same.
4. **The controls melt away** after 2.4 s without a movement, together with the pointer. They stay while paused, while a control has the keyboard's focus, and while the pointer is on them.
5. **Scrubbing.** The film follows the finger, and its time rolls. Between frames it never flashes back to the picture.
6. **At the end** it goes back to its place by itself, and the button offers to play again.

With reduced motion it fades instead of growing. Nothing runs while it's paused.

## Behaviour

- **Nothing is downloaded before a press** but the picture. Pointing at it fetches the film's length and first frame, so the press feels instant.
- **Keys**, while the player has the focus: space or K plays, arrows go 5 s, J and L 10 s, up and down the volume, M mutes, C captions, F full screen, 0 to 9 a tenth each, Escape closes. They never act on the rest of the page.
- **One at a time.** Playing one pauses any other on the page.
- Volume and captions are remembered for the visit, on every Video of the page.
- **The preview** is a second, silent copy of the film, made when the pointer first reaches the timeline. It needs no files prepared. If the server can't send parts of a file, only the time is shown. Not on touch, nor when the visitor saves data.
- Full screen is the browser's own. On an iPhone that means its own player, which we can't restyle.

## Accessibility

- The picture is one button, "Play A day on the coast, 2 minutes 14 seconds".
- Grown, it's a modal dialog named after the film. Focus goes in, and back to the button after.
- The timeline is a slider that reads "1 minute 5 seconds of 2 minutes 14, First sketch".
- Captions use the browser's own track, with our type, above the controls while those show.
- The controls' text keeps 4.5:1 on a white film, because of the shade under it.

## When things go wrong

- The film doesn't load: the picture stays, with one line and "Try again". Never an endless spinner.
- It stalls: after 400 ms a thin arc turns round the play button, not over the film.
- The browser refuses to play with sound: it stays open and paused, with the button showing.
- No picture: a quiet tone, never a black box. No length: the button stands alone.
- A tall film (9 / 16) grows to the screen's height. A 3-hour film writes 1:02:09 without moving the row.
- Unmounted while open: the page scrolls again and the film stops.

## Tests

- Node: writing and reading out times, chapters at a moment, snapping, keys.
- DOM: the button's name, nothing fetched at rest, keys, one at a time, captions, errors and trying again, cleaning up.
- Browser, with a small film made for the tests: it grows from its exact place and returns there, turned round halfway without a jump, scrubs to the right moment, controls hide and return, no frames while paused, no sideways scroll at 360 px.

Budget: 7 KB compressed with styles.

## Demo

- A short film for the docs, made from the photographs we already have and credit: slow moves over the coast, with chapters. It's ours to use, and small. Real footage can replace it any time.
- Below it: a tall one, and one played in place with captions.

## Left out on purpose

- **YouTube and Vimeo.** They only play in their own frame with their own controls, so none of the above would work. Many people do ask for them: a second piece could give their picture the same opening, and load their player only after a press.
- Streaming (HLS), speed and quality menus, casting, playlists, adverts.

## Built (2026-12-23)

As above, with these differences:

- While the preview shows, the captions step aside: they'd lie under it.
- Captions are in their own element, not the browser's drawing, so they can move above the controls. An iPhone's own full screen draws its own.
- What Lightbox and Video share is in `internal/`: `grow.ts`, `box.ts` and `focus-back.ts`.
- What's remembered for the visit is in `sessionStorage`. Exception to CONVENTIONS §1.1: films of ours on one page pause each other. They find each other by the page's own "play" events, with no shared state.
- 12.4 KB compressed with its styles, not 7: the budget was too small for a whole player.
