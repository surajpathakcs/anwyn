// What moves when something is chosen or taken out. DOM and WAAPI, no React.

const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";
const FLIGHT = 380;
const GLIDE = 320;
const GONE = 140;
const ID = "anwyn-combobox-";

/** Where something's words were, and how big. */
export interface Spot {
  rect: DOMRect;
  size: number;
}

const sizeOf = (el: Element): number => parseFloat(getComputedStyle(el).fontSize) || 16;

export const spotOf = (el: Element): Spot => ({ rect: el.getBoundingClientRect(), size: sizeOf(el) });

/** Stops what we set moving on `el` before, so that it can be measured where it belongs. */
export function still(el: Element): void {
  for (const move of el.getAnimations()) if (move.id.startsWith(ID)) move.cancel();
}

function move(el: Element, name: string, frames: Keyframe[], duration: number): Animation {
  const animation = el.animate(frames, { duration, easing: EASE });
  animation.id = ID + name;
  return animation;
}

/** A fixed layer above the page and the list, inside `host` so that it's dressed like the rest. */
function layer(host: HTMLElement, child: HTMLElement): HTMLElement {
  const el = document.createElement("div");
  el.className = "anwyn-combobox-flight";
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("inert", "");
  el.setAttribute("popover", "manual");
  el.append(child);
  host.append(el);
  if ("showPopover" in el) el.showPopover();
  return el;
}

function until(animation: Animation, el: HTMLElement): void {
  const drop = (): void => el.remove();
  void animation.finished.then(drop, drop);
}

/** The words leave `from` and come to rest on those of `to`, which wait out of sight. */
export function fly(host: HTMLElement, text: string, from: Spot, to: HTMLElement): void {
  const look = getComputedStyle(to);
  const rtl = look.direction === "rtl";
  const rect = to.getBoundingClientRect();
  const start = rtl
    ? rect.right - (parseFloat(look.paddingRight) || 0)
    : rect.left + (parseFloat(look.paddingLeft) || 0);
  const scale = from.size / sizeOf(to);
  const words = document.createElement("span");
  words.textContent = text;
  words.dir = rtl ? "rtl" : "ltr";
  const x = from.rect[rtl ? "right" : "left"] - start;
  const y = from.rect.top + from.rect.height / 2 - (rect.top + rect.height / 2);
  Object.assign(words.style, {
    font: look.font,
    letterSpacing: look.letterSpacing,
    top: `${rect.top + rect.height / 2}px`,
    [rtl ? "right" : "left"]: `${rtl ? document.documentElement.clientWidth - start : start}px`,
    maxWidth: `${Math.max(rect.width, from.rect.width / scale)}px`,
    transformOrigin: rtl ? "100% 50%" : "0 50%",
  });
  const carrier = layer(host, words);
  until(
    move(
      words,
      "fly",
      [{ transform: `translate(${x}px, ${y}px) translateY(-50%) scale(${scale})` }, { transform: "translateY(-50%)" }],
      FLIGHT,
    ),
    carrier,
  );
  move(to, "wait", [{ color: "transparent" }, { color: "transparent" }], FLIGHT);
}

/** The bed of a new tag comes up under the words on their way. */
export function arrive(tag: Element): void {
  move(tag, "bed", [{ backgroundColor: "transparent", borderColor: "transparent", offset: 0 }], FLIGHT);
  const cross = tag.querySelector("button");
  if (cross) move(cross, "cross", [{ opacity: 0, offset: 0 }], FLIGHT);
}

/** From where it was on screen to where it is now. */
export function glide(el: Element, was: DOMRect): void {
  const now = el.getBoundingClientRect();
  const x = was.left - now.left;
  const y = was.top - now.top;
  if (x || y) move(el, "glide", [{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }], GLIDE);
}

export function grow(el: Element, was: number): void {
  const height = el.getBoundingClientRect().height;
  if (height !== was) move(el, "grow", [{ height: `${was}px` }, { height: `${height}px` }], GLIDE);
}

/** A copy of the tag stays where it was, to shrink away. */
export function vanish(host: HTMLElement, tag: HTMLElement): void {
  const rect = tag.getBoundingClientRect();
  const copy = document.createElement("span");
  copy.className = tag.className;
  copy.innerHTML = tag.innerHTML;
  Object.assign(copy.style, {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  const carrier = layer(host, copy);
  until(
    move(
      copy,
      "gone",
      [
        { opacity: 1, scale: "1" },
        { opacity: 0, scale: "0.8" },
      ],
      GONE,
    ),
    carrier,
  );
}
