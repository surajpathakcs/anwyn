# Scene

Your page on the screen of a real-looking laptop, inside a calm photograph. For portfolios, case studies and product pages. Status: **built with two rooms, not released.** The test it came from is in `experiments/scene`. What is still open is under Order of work.

The one idea: **the screen belongs to the room.** At night it wakes and its light spreads over the keys and the table, in the colours of the page. By day the page comes up through what the glass was mirroring.

## Who uses it, and for what

- A developer or designer whose project is a website, and whose screenshot looks plain.
- A product page that wants to show the app in use, without a video shoot.
- An agency with ten case studies that should look like one set.

They change the screenshot, and the cover has changed. No design tool, no new mockup.

## What we already have

- **Compare, Develop, Lightbox, Bento** show pictures. None puts one inside another.
- `internal/loop.ts` (pauses offscreen and in a hidden tab), `internal/in-view.ts`, `internal/image.ts` (`whenImageReady`), `internal/media.ts` (`useReducedMotion`) and `internal/math.ts` cover most of the plumbing.
- The test's `plates.py` makes a scene's layers from a photo with a green screen.

## API

```tsx
import { Scene } from "anwyn/scene";
import { herbs } from "./scenes/herbs";

<Scene room={herbs} shot="/quirran.webp" alt="The Quirran guest house website" />

<Scene room={herbs} label="The booking app, in use">
  <video src="/booking.mp4" autoPlay muted loop playsInline />
</Scene>
```

| Prop | Type | Default | |
|---|---|---|---|
| `room` | `SceneRoom` | | The photo, where its screen is, and its layers. |
| `shot` | `string` | | A picture of the page. Taller than the screen, it scrolls. |
| `alt` | `string` | | Describes the shot. Required with `shot`. |
| `children` | `ReactNode` | | Something live on the screen instead of `shot`. |
| `label` | `string` | | Names the scene. Required with `children`. |
| `width` | `number` | `1120` | How wide the screen is in the page's own CSS pixels. Its height follows from the photo. |
| `scroll` | `"auto" \| "page" \| "none"` | `"auto"` | By itself, with the visitor's own scrolling, or not at all. |
| `stops` | `number[]` | one screen at a time | Where `"auto"` rests, in the page's CSS pixels from its top. |
| `light` | `string` | from `shot` | The colour the screen gives off, for `children` or a shot we can't read. |
| `awake` / `defaultAwake` / `onAwakeChange` | `boolean` | wakes when first in view | Whether the screen is on. |
| `labels` | `Partial<SceneLabels>` | English | Pause, Play. |
| `loading` | `"lazy" \| "eager"` | `"lazy"` | When its pictures are fetched. |
| `crossOrigin` | `string` | | For a shot on another site, so its colours can be read. |

The rest goes to the root `<div>`. There is no `theme`: a photograph looks the same in both schemes (CONVENTIONS §4.6).

```ts
interface SceneRoom {
  photo: string;                       // ideally with its screen cut out
  size: [number, number];              // the pixels the corners are given in
  screen: [Point, Point, Point, Point]; // top left, top right, bottom right, bottom left
  ratio?: number;                      // the real screen's width for its height. Default 1.6
  cut?: boolean;                       // the photo's screen is transparent. Default false
  dim?: string;                        // the cut-out photo's shape in black, to darken the room
  glow?: [string, string, string];     // what the screen lights, in red, green and blue
  mirror?: string;                     // what the glass reflects
  brightness?: [asleep: number, awake: number]; // of the room, 0 to 1. Default [1, 1]
  power?: number;                      // of the screen, 0 to 1. Default 1
  reflection?: [asleep: number, awake: number]; // of the mirror, 0 to 1. Default [0.3, 0.06]
}
```

**Only `photo`, `size` and `screen` are needed**, so anyone can use a photo of their own: the page is then laid over it. A cut-out photo lies over the page instead, which gives the notch, the rounded corners and the edges for nothing. Glow, dimming and mirror each work alone.

**No photo is built in** (CONVENTIONS §1.2). The scenes we make are downloads on the docs page and items in the registry, each a folder of pictures and one small `.ts` file. The npm package stays small.

## How it looks

- The photograph is the design. No frame, caption, badge or shadow of ours.
- The page is as sharp as the photo and no sharper. By day it is a little dimmer than a real white, because the room is bright.
- The glow has the average colour of what is on the screen now, worked out in linear light. White pages light the desk, dark ones barely do.
- The pause button sits in a corner, small and quiet. It shows on hover, on focus and always on touch.

## How it moves

1. **Waking.** 2.6 s. The backlight comes first (0 to 12%), then the page (14 to 50%), then the light in the room (16 to 85%), so the room follows the screen.
2. **When.** Once, when a third of it is in view, the pictures are decoded, and 20 frames in a row came on time (4 s at most). Without that wait, the first wake stuttered in the test.
3. **Sleeping.** 1.1 s, the same way back. Turned round halfway, it goes on from where it is.
4. **Scrolling by itself.** Rests 1.9 s at each stop, moves 1.9 s (quartic, in and out), and returns to the top in 2.6 s. The glow follows on every frame.
5. **With the page** (`scroll="page"`): from its top to its end while the scene crosses the viewport. No timer.
6. **Still state (reduced motion):** awake, at the top, with its glow. Nothing moves. `awake` still works, at once.

Is it still pleasant the 50th time? It wakes once per visit. Whoever doesn't want movement beside their text uses `scroll="page"` or `"none"`.

## Accessible

- With `shot`, a real `<img alt>` stays in the tree; everything that is drawn is `aria-hidden`. With `children`, the root is a `group` named by `label`.
- `scroll="auto"` moves for more than five seconds, so it **must** have a way to pause it (WCAG 2.2.2): a real button, `Pause` or `Play`. It isn't rendered for `"page"`, `"none"` or a shot that fits.
- Live children keep their focus and links. Asleep, they are `inert`.
- Text in the shot can't be read by everyone: the docs say to put what matters in `alt` or beside the scene.

## Files

```
scene/
  index.ts  types.ts  scene.css
  scene.tsx         props in, layers out, controlled or not
  engine.ts         in view, waking, scrolling, glow: one loop
  slices.ts         the shot in canvases
  corners.ts        four corners to one matrix3d              (pure)
  tour.ts           time to scroll position, stops            (pure)
  average.ts        running sums of a shot's rows to a colour (pure)
```

And outside the package: `tools/scene/` with the script that makes a room (from `plates.py`), and `apps/docs/public/scenes/<name>/`.

## Learned in the test, and to keep

Each of these fixed something seen or measured:

- **Fade covers, not contents.** A dark cover over the page and a black copy of the photo over the room, by `opacity`. Fading the page itself, or `filter: brightness()` on the photo, froze the wake for about 250 ms.
- **Glow is three pictures** (red, green, blue), blended with `screen`, whose opacities are the colour. Tinting one picture repainted it on every frame.
- **Never quite invisible.** A layer at opacity 0, or under a cover at 1, isn't prepared until it shows. Use 0.012 and 0.998. At 0.99 the sleeping page can be seen.
- **Cut the shot into canvases** of 512 px once, at 1.5 times. A tall picture was decoded again while it scrolled.
- **Clamp the bezel only where there was green**, or the metal at the corners gets dark nicks.
- **Green screens leave too little light on the desk** to use as the glow. Make it from the photo's own surfaces and the distance to the hinge.

## Edge cases

A shot shorter than the screen (it stays at the top, over its own last colour). A shot over 12,000 px tall (slices only near the view, released behind it). A shot from another site without CORS (no colour can be read: `light`, or a neutral white, and one warning in development). A picture that fails (`data-anwyn-state="error"`: the photo with a sleeping screen, and the alt text). Corners that cross, or lie on a line (no page, warned once). `stops` past the end. Zero width. Resizing halfway. Several scenes on one page: each wakes by itself, and only those in view run.

States: `loading | asleep | waking | awake | still | error`.

## Without JavaScript, and before it

The server's HTML shows the photo with the top of the shot in place, awake. The matrix needs the scene's width in pixels; try `scale(tan(atan2(100cqw, 1280px)))`, which gives a plain number in CSS. It works in Chrome with scripts off. **Not tried in Safari or Firefox.** With scripts, the engine sets the scale.

## Performance

- Frame work under 2 ms: one transform, three opacities, and two more while waking. Between stops the loop sleeps on a timer; at rest nothing runs.
- Measured in the test at 1240 px wide on integrated graphics: 60 frames a second waking, scrolling and sleeping. One long frame comes while the screen is still black.
- A room under 400 KB in all (the test: 211 KB by night, 386 KB by day). The shot is the user's; the docs say how to keep it under 600 KB.
- Memory: a 3,244 px page takes about 33 MB in slices. Hence the limit above.

## Tests

- Node: `corners` maps the four corners exactly, and says no to impossible ones; `tour` rests, moves and loops, with no stops, one, and stops past the end; `average` on white, black and halves.
- SSR: the photo, the shot and its alt text, the same twice.
- DOM: names, pause and play, controlled `awake`, `inert` children, reduced motion, a failed picture, clean unmount.
- Browser: the page's corners land on the photo's within 1 px at three widths; it wakes once; pausing stops it where it is; asleep, no trace of the page can be seen; it stops offscreen; nothing overflows at 360 px.
- By hand, before release: Safari, an iPhone, and a mid-range Android phone. None has been tried.

## Demo

The herbs, with the Quirran website. Under it, a switch between day and night with the same page: the quickest way to see that the light is worked out and not painted. Then `scroll="page"`, and a photo of the visitor's own with four corners to drag, which prints the `SceneRoom`.

## The photos, and the right to share them

Checked on 2026-12-23. This is a reading of the terms, not legal advice.

- They were made with Figma's image generator, by OpenAI's image model.
- **They are ours to use and share, as far as Figma goes.** "As between Customer and Figma, Customer retains all right, title, and interest in Customer's Input and Output" ([Figma AI Terms §2](https://www.figma.com/legal/ai-terms/), 30 October 2026). Nothing there forbids passing them on.
- **They aren't exclusive.** Someone else may get a similar picture (§6), clearances are our job (§6), and in many countries a generated picture may have no copyright. So we can share them, but may not be able to stop others from copying them.
- **Say that they are generated.** The [Acceptable Use Policy](https://www.figma.com/legal/aup/) (7 December 2026) forbids passing AI output off as human work, and removing metadata that marks it. The originals have such a mark (C2PA Content Credentials), and **our conversion to WebP drops it.**

So, before any scene is published:

1. The docs and each scene's folder say "Generated image". Never "photograph by", never "real photograph".
2. The script carries the mark over, or signs the result as made from the original (`@contentauth/c2pa-node`, MIT). If that can't be done for WebP, ship a format where it can. At the least, write the IPTC digital source type for generated media into the file. **Only that last part is done:** `make_room.py` writes it into every picture. The signing library couldn't run on the owner's Windows machine, where Application Control blocks it, so signing is still to do on a machine that allows it.
3. The originals stay in the repo, untouched.
4. The scenes get a licence line of their own, apart from the code's MIT, without claiming more than we have.
5. No maker's logo or name on a device, and none in our words: "laptop", not a brand.

**Sharper photos.** The generator gives 1280 × 960, which is soft beyond about 700 px on a sharp screen. Before release, find a way to 2560 wide (a larger generation, or an upscaler whose terms allow sharing), or photograph a set ourselves, which would also settle the points above.

## Order of work

1. Done: the piece, with the two rooms of the test, and `tools/scene`.
2. The signed provenance mark. The corner-dragging demo. Browser tests for three widths, offscreen and asleep. A real video on the screen.
3. Safari and phones.
4. Larger pictures.
5. A monitor (moss, blue metal, olive), to prove another shape.

## Left out on purpose

Turning the device, a moving camera, opening the lid, hands, several devices in one photo, phones (until there are photos worth it), and any 3D model.
