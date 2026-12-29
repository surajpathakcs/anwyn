# Recipes

- [Fold](#fold): an answer, a group, a "more" that opens and closes
- [Join and leave a list](#join-and-leave-a-list)
- [Glide to new contents](#glide-to-new-contents): a dialog, a card or tabs whose contents change
- [Grow out of a button](#grow-out-of-a-button)
- [Both, on one dialog in React](#both-on-one-dialog-in-react)
- [What goes wrong](#what-goes-wrong)
- [What browsers can do](#what-browsers-can-do)

## Fold

The row of a grid goes from `0fr` to `1fr`. It needs no script, no height, and turns round halfway by itself.

```html
<button aria-expanded="false" aria-controls="more">More</button>
<div class="fold" id="more"><div>…</div></div>
```

```css
.fold {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 270ms cubic-bezier(0.4, 0, 0.1, 1);
}
.fold > div {
  min-height: 0; /* without it, it never gets smaller than its words */
  overflow: hidden;
  visibility: hidden; /* so Tab and screen readers skip what's closed */
  transition: visibility 0s 270ms;
}
[aria-expanded="true"] + .fold {
  grid-template-rows: 1fr;
  transition-duration: 360ms;
}
[aria-expanded="true"] + .fold > div {
  visibility: visible;
  transition-delay: 0s;
}
@media (prefers-reduced-motion: reduce) {
  .fold,
  .fold > div {
    transition: none;
  }
}
```

- Padding goes on something inside the inner `div`. On the `div` itself it never folds away.
- `overflow: hidden` cuts focus rings at the sides. Give the `div` a little padding at the sides and the same negative margin.
- If only one of several is open at a time, give opening and closing the same time.

## Join and leave a list

Joining is CSS. Put the class only on rows that join **later**, or the whole list unfolds when the page opens.

```css
.joins {
  height: 3.5rem;
  overflow: clip;
  transition:
    height 360ms cubic-bezier(0.4, 0, 0.1, 1),
    opacity 360ms ease;
}
@starting-style {
  .joins {
    height: 0;
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .joins {
    transition: none;
  }
}
```

It needs a height it knows. For rows of any height, which is most of them, use a grid:

```css
.joins {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 360ms cubic-bezier(0.4, 0, 0.1, 1);
}
.joins > div {
  min-height: 0;
  overflow: clip;
}
@starting-style {
  .joins {
    grid-template-rows: 0fr;
  }
}
```

Borders and padding go on an element **inside** that `div`. On the row or the `div`, the row jumps by that much.

Leaving needs the row to stay a moment longer. `scripts/leave-list.js` folds it away, then you take it out:

```js
import { foldAway } from "./leave-list.js";

list.focus(); // first, since the row had the focus
await foldAway(row);
row.remove(); // or setRows((now) => now.filter(({ id }) => id !== row.id))
```

- The list needs `tabindex="-1"`, or `focus()` does nothing.
- In React, filter `now`, not the `rows` you had when it was pressed. Otherwise a row that was removed meanwhile comes back.

If the server refuses, put it back where it was and say so.

## Glide to new contents

`scripts/glide-size.js` watches what's inside and glides the box around it. The box has no height of its own, and its first child holds the contents.

```js
import { glideSize } from "./glide-size.js";

const stop = glideSize(document.querySelector(".card"));
```

In React 19 a ref can return how to stop:

```jsx
const glide = useCallback((box) => glideSize(box), []);

<div ref={glide} className="card">
  <div>{step === 1 ? <Name /> : <Secret />}</div>
</div>;
```

What's new fades in. A new `key` makes it start again:

```css
.step {
  transition: opacity 300ms ease;
}
@starting-style {
  .step {
    opacity: 0;
  }
}
```

- Buttons that are there before and after have to ride with the bottom edge. Laid out after the contents, they jump to their new place and are cut off until the edge gets there. Hold them to the edge: `position: absolute; inset: auto 0 0` in a box with `position: relative`, with their own background, and that much padding under the contents.
- A message that comes and goes needs its words until it has folded. Keep the last text, and empty it afterwards.
- A button whose label changes ("Save" to "Saving…") changes width in one frame. Give it a `min-width` that fits the longer one.
- In a dialog that is centred on the page, both edges move, each by half.

## Grow out of a button

`scripts/grow-from.js` takes the button and the card. The card has its final size and place from the start. It's moved over the button and cut down to its size with `clip-path`, then let out.

```js
import { growFrom } from "./grow-from.js";

const move = growFrom(button, dialog);

button.onclick = () => {
  if (!dialog.open) dialog.showModal();
  move.open();
};
async function close() {
  if (await move.close()) dialog.close(); // false: it was opened again meanwhile
}
dialog.oncancel = (event) => {
  event.preventDefault(); // Escape would close it in one frame
  close();
};
```

- `clip-path` also cuts off the card's `box-shadow`. For a shadow, put `filter: drop-shadow(…)` on an element around the card. A `<dialog>` can't have one around it: make the dialog see-through and the card its only child, and use `dialog.firstElementChild` as the card.
- Why not `scale`: the words are squashed on the way, and whatever measures itself as it appears (a slider, a tab's underline) gets the wrong size. For something that nearly fills the window, growing it can also make people dizzy.

## Both, on one dialog in React

The commonest case: a card grows out of its button, and its contents change while it's open. Three layers, each with one job: the `<dialog>` is see-through and has the shadow, the card is moved and cut, and what is in it is measured.

```jsx
function NewKey() {
  const button = useRef(null);
  const dialog = useRef(null);
  const card = useRef(null);
  const move = useRef(null);
  const visit = useRef(0);
  const [secret, setSecret] = useState(null);

  useEffect(() => {
    move.current = growFrom(button.current, card.current);
    return glideSize(card.current);
  }, []);

  function open() {
    if (!dialog.current.open) {
      visit.current++;
      flushSync(() => setSecret(null)); // now, since the card is measured as it opens
      dialog.current.showModal();
    }
    move.current.open();
  }
  async function close() {
    visit.current++;
    if (await move.current.close()) dialog.current.close();
  }
  async function make() {
    const mine = visit.current;
    const made = await makeKey();
    if (mine === visit.current) setSecret(made); // not if it was closed meanwhile
  }

  return (
    <>
      <button ref={button} onClick={open}>
        New key
      </button>
      <dialog
        ref={dialog}
        aria-label="New key"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <div ref={card} className="card">
          <div className="contents">
            {secret ? (
              <p key="made" className="step">
                {secret}
              </p>
            ) : (
              <button key="new" onClick={make}>
                Make the key
              </button>
            )}
          </div>
          <div className="foot">
            <button onClick={close}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
```

```css
dialog {
  padding: 0;
  border: 0;
  background: none;
  overflow: visible; /* or the shadow and the card on its way are cut off */
  filter: drop-shadow(0 20px 24px rgb(0 0 0 / 0.25));
}
.card {
  position: relative;
  border-radius: 20px;
  background: white;
}
.contents {
  padding: 28px 28px 80px;
}
.foot {
  position: absolute;
  inset: auto 0 0;
  padding: 8px 28px 28px;
  border-radius: 0 0 20px 20px;
  background: white;
}
@media (max-height: 480px) {
  dialog {
    overflow: auto; /* it has to scroll when it doesn't fit */
  }
}
```

`.step` is the fade from [Glide to new contents](#glide-to-new-contents). If a pressed button goes away with the old contents, move the focus to what replaced it.

## What goes wrong

| You see                                            | Because                                                                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| The glide is written, but nothing glides, in React | The old height was read in an effect's cleanup. The contents have changed by then. Keep the last height that was painted instead    |
| It closes to nothing for a frame, then grows back  | `@starting-style` starts again whenever something comes back from `display: none`. Leave out the start for what only comes back     |
| A scrollbar flashes                                | `overflow: auto` while the box is smaller than its contents. Use `overflow: clip` during the glide                                  |
| It lags behind something else that opens           | Two things animate one height. Let the inner one lead, and follow it without a glide                                                |
| It hardly moves when it's changed again and again  | Each new glide starts slowly. For what changes often, use the quick curve, or none                                                  |
| "ResizeObserver loop…" in the console              | The box that is animated is also the one that is watched. Watch what's inside it                                                    |
| Contents drift while the box glides                | A fixed height on a grid or flex box spreads them. Set `align-content: start`                                                       |
| Focus rings or menus are cut                       | `overflow` or `contain: paint` on the box. Only during the glide, or `overflow-y: clip` alone                                       |
| It leaves in one frame in Safari or Firefox        | `transition-behavior: allow-discrete` for `display` doesn't work there for dialogs. Animate first, and close it when that has ended |

Animating `height` and grid rows makes the browser lay out the page on each frame. That's fine for a card and what is below it. For a page with thousands of elements below it, put `contain: layout` on the parts that don't change, or don't animate it.

## What browsers can do

As of December 2026. Where something is missing, the change happens at once, which is a fair way to fail.

| Feature                           | Chrome, Edge | Firefox | Safari       |
| --------------------------------- | ------------ | ------- | ------------ |
| Grid rows from `0fr` to `1fr`     | 107          | 66      | 16           |
| `@starting-style`                 | 117          | 129     | 17.5         |
| `overflow: clip`                  | 90           | 81      | 16           |
| Animated `clip-path`              | 55           | 49      | 12.1         |
| `interpolate-size`, `calc-size()` | 129          | no      | preview only |

`interpolate-size: allow-keywords` lets CSS animate to `height: auto`. Use it as an extra, not as the only way. It can't go from one `auto` height to another, so changed contents still have to be measured. On a flex item it also needs `min-height: 0`.

## Where this comes from

- For something that is in view all along, a curve that starts and lands softly: [Carbon](https://carbondesignsystem.com/elements/motion/overview/). People also followed moving dots best with one ([Dragicevic and others, 2011](https://cs.au.dk/~elm/pdf/timedistort.pdf)).
- Moving things one after another hardly helps, or hurts: [Chevalier and others, 2014](https://hal.archives-ouvertes.fr/hal-01054408v1).
- No motion on what people do often, and let them interrupt it: [Apple](https://developer.apple.com/design/human-interface-guidelines/motion).
- Shorter times than ours, and why: [Nielsen Norman Group](https://www.nngroup.com/articles/animation-duration/).
- The 8px, the three quarters and the exact times are our own, from trying them.
