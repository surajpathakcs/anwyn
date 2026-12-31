---
name: check-motion
description: Look at an animation frame by frame in a real browser and say whether it is smooth, with numbers and pictures. Use before saying that a transition, hover, dialog, accordion or page animation is done, when a user says something jumps, flickers, stutters, snaps or "feels off", or to compare a movement before and after a change. Works on any web page, local or live.
---

# Check motion

Code that looks right can still snap, flicker or show a ghost for two frames. People feel it and can't name it. This finds the frame.

## Watch it

`scripts/watch.mjs` in this skill's folder opens the page in Chrome, does the steps you give it, and watches the last one. Run it from a folder that has Playwright. If the project doesn't, leave it alone: `npm i playwright-core` in a temporary folder, and run it from there.

```sh
node <this skill>/scripts/watch.mjs http://localhost:3000/settings \
  --watch "dialog" \
  --do "press:New key" --do "type:Name=Website" --do "press:Make the key"
```

```
height 284.2 → 311.1px in 17ms, 2 sizes, biggest step 26.9px (100% of the way): IT SNAPS
```

- `--watch` is the element that should change size or place, as a CSS selector. "Its box never changed" means you chose the wrong one. To check that something beside the movement stays put, add `--expect-still`.
- Run it for **each way**: opening, then closing (`--do press:Open --do press:Close`).
- Then with `--width 390`, with `--dark`, and with `--reduced`, which should go straight there.
- `--help` lists the steps and options.

It writes a sheet of stills in slow motion. **Open that picture and look at it.** The numbers only know about size and place.

## What to look for in the stills

| You see                                             | It is                                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A word, icon or shadow that is there, then isn't    | Something that isn't part of the movement. Fade it, or move it with the rest          |
| A faint box round a smaller one                     | A shadow or border at the final size while the card isn't                             |
| The page showing through two overlapping things     | Both fade at once. Keep the lower one solid until it's covered                        |
| Words cut at the edge                               | They come before there is room, or stand still while the edge passes over them        |
| A scrollbar for a moment                            | `overflow: auto` while it's smaller than its contents. Use `overflow: clip` meanwhile |
| An empty box for more than two or three stills      | The contents come too late                                                            |
| Backdrop, card and contents starting at other times | Different times or curves for one movement                                            |

## What the numbers mean

- **Biggest step** is the most it moved in one frame, as a share of the whole way. With a soft start and landing, 12 to 20% is normal: the shorter it takes, the more. Above 25% can be seen, and above 80% is a snap.
- **Turned back** means that it went one way, then the other. Unless it's a spring, two things are moving it, or it was measured at the wrong moment.
- **Frames were dropped** is about the computer, not the design. Run it again with nothing else running. "Can't tell" means that so many were dropped that the run proves nothing. If it's every time, find what is slow in the browser's performance panel.

## Then try to break it

1. Close it while it opens: `--do press:Open --then 150:press:Close`. It should turn round from where it is, and nothing in it should flash. Then the other things by hand, or in a test.
2. Press twice, quickly.
3. Change its contents while it moves.
4. Use the keyboard alone: is the focus where it should be straight away?

## Say what you found

Give the numbers before and after, and what you looked at. If you couldn't run it, say that it's unchecked. "It should be smooth" isn't a result.
