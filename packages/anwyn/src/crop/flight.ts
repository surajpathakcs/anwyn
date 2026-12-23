// A picture of the result flies from the frame to where it was for. Outside React: Crop may be gone by then.

const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

const placed = (el: Element): Keyframe => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return {
    left: `${String(left)}px`,
    top: `${String(top)}px`,
    width: `${String(width)}px`,
    height: `${String(height)}px`,
    borderRadius: getComputedStyle(el).borderTopLeftRadius || "0px",
  };
};

/** Call while the frame is still there, then let the app take Crop away: the landing is measured a frame later. */
export function fly(result: Blob, frame: HTMLElement, target: HTMLElement): void {
  if (!("animate" in target)) return;
  const url = URL.createObjectURL(result);
  const start = placed(frame);
  const picture = document.createElement("img");
  picture.alt = "";
  picture.src = url;
  picture.setAttribute("aria-hidden", "true");
  picture.setAttribute("data-anwyn-crop-flight", "");
  picture.style.cssText =
    "position:fixed;inset:auto;margin:0;border:0;padding:0;background:none;overflow:clip;max-width:none;object-fit:cover;pointer-events:none;z-index:2147483647";
  Object.assign(picture.style, start);
  // The top layer, above a dialog too.
  picture.popover = "manual";
  document.body.append(picture);
  if ("showPopover" in picture) picture.showPopover();
  // An animation, so the target's own styles stay its own.
  const hidden = target.animate({ opacity: [0, 0] }, { duration: 1, fill: "forwards" });

  const land = (): void => {
    hidden.cancel();
    picture.remove();
    URL.revokeObjectURL(url);
  };
  requestAnimationFrame(() => {
    if (!target.isConnected) {
      land();
      return;
    }
    const flight = picture.animate([start, placed(target)], { duration: 520, easing: EASE, fill: "forwards" });
    flight.finished.then(land, land);
  });
}
