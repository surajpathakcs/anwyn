// Colours only the browser knows, such as "tomato". No React.
import type { Hsva } from "./colour";
import { parse } from "./spelling";

/** Not colours of their own: they take one from around them. */
const BORROWED = /^(currentcolor|inherit|initial|revert|revert-layer|unset)$/;

export function browserReads(text: string): Hsva | null {
  const word = text.trim().toLowerCase();
  if (!/^[a-z]+$/.test(word) || BORROWED.test(word)) return null;
  const probe = document.createElement("span");
  probe.style.color = word;
  if (!probe.style.color) return null;
  document.body.append(probe);
  const colour = parse(getComputedStyle(probe).color);
  probe.remove();
  return colour;
}
