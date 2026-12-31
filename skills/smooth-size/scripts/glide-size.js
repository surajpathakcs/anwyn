const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";

/**
 * Glides `box` to its new height whenever what's in it changes size. Give `box` no height of its own. Its first
 * child holds the contents; any other has to be out of the flow, like a footer held to the bottom edge. Returns how to
 * stop.
 */
export function glideSize(box, { duration = 400, easing = EASE } = {}) {
  const inside = box.firstElementChild;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let width = box.offsetWidth;
  let height = box.offsetHeight;
  let glide = null;

  const watch = new ResizeObserver(() => {
    const from = glide ? box.offsetHeight : height; // where it is now, also halfway
    glide?.cancel();
    glide = null;
    const sameWidth = box.offsetWidth === width;
    width = box.offsetWidth;
    height = box.offsetHeight;
    // A window being resized is followed as it goes, and so is a fold inside that glides by itself.
    if (!sameWidth || Math.abs(height - from) < 1 || calm.matches || foldsInside(inside)) return;
    const mine = box.animate(
      [
        { height: `${from}px`, overflow: "clip" },
        { height: `${height}px`, overflow: "clip" },
      ],
      { duration, easing },
    );
    glide = mine;
    mine.onfinish = () => {
      if (glide === mine) glide = null;
    };
  });
  watch.observe(inside, { box: "border-box" }); // not `box`: that has the height being glided through
  return () => {
    watch.disconnect();
    glide?.cancel();
  };
}

const foldsInside = (el) =>
  el
    .getAnimations({ subtree: true })
    .some(
      ({ effect, playState }) =>
        playState === "running" &&
        effect
          .getKeyframes()
          .some((frame) => Object.keys(frame).some((name) => /height|blockSize|gridTemplateRows/i.test(name))),
    );
