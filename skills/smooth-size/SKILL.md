---
name: smooth-size
description: Make cards, dialogs, panels and lists change size smoothly instead of snapping, and know when to leave them alone. Use when something "jumps", "snaps", "pops" or "expands instantly", when a dialog changes size because its contents changed, when a card should grow out of the button that opened it, when an accordion or a new row should unfold, or when a user asks for a transition that feels smooth, natural or premium. Works in any web project, with or without Anwyn.
---

# Smooth size

A size change is smooth when the eye can follow one thing from its old size to its new one. Most of the work is choosing the few places that need it.

## 1. Does it need it?

Often the right answer is to write no code. Animate a size change only if **all four** are true:

1. **It's seen.** The surface is on screen, and people are looking at it when it changes.
2. **It's one event**: a press, or an answer from the server. Not something that goes on and on.
3. **It's big enough to notice.** Something moves by about 8px or more.
4. **It's occasional.** People don't do it many times a minute.

Leave it alone, or keep it quick, when:

| It is                                               | Because                                                                |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| Growing as someone types                            | Room has to be there before the caret is. At most 200ms, starting fast |
| Results filtered by typing, or moved through by key | The list changes with every key, and people are reading it             |
| Resized by the window, a drag or a finger           | It has to stay under the hand. Follow it exactly                       |
| Text that is still arriving                         | A new glide starts before the last has ended                           |
| A long table or list                                | Moving hundreds of rows costs frames and hides what changed            |
| Its first appearance with the page                  | Nothing changed. It only delays reading                                |
| Something that already moves well                   | Two movements at once are worse than one                               |

First check that it isn't there already and broken. A glide that is written but never runs is common: watch it (section 5) before you add a second one.

Say which places you left alone, and why. "Everything moves now" is a fault, not a feature.

## 2. Choose the speed

If the project has its own times and curves, use those. If not:

| What happens                                        | Time      | Curve                            |
| --------------------------------------------------- | --------- | -------------------------------- |
| A row or an answer unfolds under what was pressed   | 240–360ms | `cubic-bezier(0.4, 0, 0.1, 1)`   |
| A surface in view changes size                      | 300–440ms | `cubic-bezier(0.4, 0, 0.1, 1)`   |
| A card grows out of its button                      | 450–620ms | `cubic-bezier(0.4, 0, 0.1, 1)`   |
| It has to answer at once: a menu, a field's message | 120–200ms | `cubic-bezier(0.2, 0.9, 0.2, 1)` |

- The first curve gathers speed and lands softly, so the eye catches the start. The second is at full speed in its first frame: right for an answer, but on a surface already in view it reads as a jump with a slow end.
- The further it goes, the longer it takes. Start at the short end, and use the long end for what is large and rare. These are a little slower than most design systems, on purpose: for a tool that people use all day, take a quarter off.
- Going back takes about three quarters of the time. Not when one closes as another opens: give both the same, or what is below them bobs.
- Things that move together share one time and one curve: the surface, its shadow, its icon, what is in it, and what it pushes along. Don't stagger them.
- However long the glide is, the press shows at once.

## 3. Choose the way

| What it is                                             | Use                                                                            |
| ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| It opens and closes, and its contents are always there | Grid rows from `0fr` to `1fr`, in CSS alone                                    |
| A new row joins a list, or one leaves                  | `@starting-style` to join, and [leave-list.js](scripts/leave-list.js) to leave |
| Its contents change for others of another height       | [glide-size.js](scripts/glide-size.js), which measures and animates `height`   |
| It grows out of a button                               | [grow-from.js](scripts/grow-from.js), which cuts it down and lets it out       |

Read [references/recipes.md](references/recipes.md) for the one you need before you write it: how to use it, in React too, and what goes wrong. The scripts have no dependencies. Copy them into the project and keep what it needs.

With Anwyn, look first at what is already there: `Dialog` glides whenever its contents change size and grows out of its button, and `Accordion`, `Tabs`, `Form` and `Upload` do their own. Don't add another movement around them.

## 4. Rules that make it feel right

1. **Start from where it is now**, not from where it was going. Read the height on screen before you cancel the last glide.
2. **New contents fade in; the surface glides.** Old contents go at once. Two texts fading over each other can't be read. The same when a layout turns from a column into a row: solid things can travel, words fade in at their new place.
3. **Nothing changes in a single frame**: not a label, a shadow, a scrollbar or a colour. That one frame is usually what people mean by "something is missing".
4. **The shadow belongs to the card.** Drawn at full size round a half-open card, it is a grey ghost.
5. **What's inside moves with the edge nearest it**, rather than standing still while the edge passes over it. The buttons at the foot of a card ride with its lower edge.
6. **One of two overlapping things stays solid** while the other fades. Both half see-through show the page behind them.
7. **Focus and clicks don't wait.** Move the focus straight away, and never block a press until a movement ends.
8. **With reduced motion, size and place change at once.** A short fade may stay. Do it in `@media (prefers-reduced-motion: reduce)`, and in scripts before you call `animate`. Never wait for a `transitionend` that then won't come.

## 5. Look at it

You can't judge movement from code. Before you say it's done:

1. **Its size on every painted frame.** With these curves the fastest frame, at 60 a second, covers about an eighth of the way at 440ms, a sixth at 360ms and a fifth at 260ms. Much more in one frame is a jump. Nothing goes back on itself.
2. **Six to eight stills**, opening and closing. Look for ghosts, cropped words, missing labels, empty boxes and scrollbars.
3. **Halfway.** Close it while it opens. Change it again while it glides.
4. **Reduced motion, 390px wide, and dark.**

The `check-motion` skill has a script for the first two. Without it, slow everything down in the browser's own Animations panel to 10%, and look. If you can't run a browser, say that the movement is unchecked.
