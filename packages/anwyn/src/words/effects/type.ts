// Someone at a keyboard: selects the word, thinks for a breath, types over it. Now and then a finger slips.
import { clamp, damp, easeInOutSine } from "../../internal/math";
import { copyOf, make, type Effect } from "../scene";
import { typingOf } from "../typing";

export const effect: Effect = (scene) => {
  const { layer, from, to, rtl, random } = scene;
  const { select, keys, length } = typingOf(from.text, to.text, random);
  const chosen = make(layer, "anwyn-words-chosen");
  const old = copyOf(scene, "from");
  const typed = make(layer, "anwyn-words-typed");
  const text = make(typed, "anwyn-words-glyphs");
  const caret = make(layer, "anwyn-words-caret");
  let now = -1;
  let end = 0;
  let width = from.width;
  // Where the caret stands before each letter of the old word, from its start.
  const stops = [...from.parts.map(({ x, w }) => (rtl ? to.width - x - w : x)), from.width];

  const putCaret = (x: number): void => {
    caret.style.transform = `translateX(${String(rtl ? -x : x)}px)`;
  };
  return {
    length,
    draw(t) {
      let key = -1;
      while (key + 1 < keys.length && keys[key + 1].at <= t) key++;
      if (key < 0) {
        const swept = easeInOutSine(clamp((t - select[0]) / (select[1] - select[0])));
        const x = stops[Math.round((1 - swept) * (stops.length - 1))];
        chosen.style.width = `${String(from.width - x)}px`;
        chosen.style.insetInlineStart = `${String(x)}px`;
        putCaret(x);
        // While something is selected there is no caret.
        caret.style.opacity = swept > 0 ? "0" : "1";
        typed.style.visibility = "hidden";
        return;
      }
      if (key === now) return;
      now = key;
      old.style.visibility = chosen.style.visibility = "hidden";
      typed.style.visibility = "visible";
      text.textContent = keys[key].text;
      end = key === keys.length - 1 ? to.width : text.getBoundingClientRect().width;
      caret.style.opacity = "1";
      putCaret(end);
    },
    width(t, dt) {
      if (now < 0) return from.width;
      // What follows is pushed along at once by a letter, and comes back softly into the room left behind.
      width = Math.max(end, damp(width, end, 9, dt));
      return t >= length ? to.width : width;
    },
  };
};
