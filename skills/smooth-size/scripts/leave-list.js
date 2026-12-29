/** Folds a row away, so those below move up. Take it out of the page, or out of your state, once this has resolved. */
export async function foldAway(row, { duration = 280 } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  row.inert = true; // it can't be pressed again on its way out
  const { height, paddingTop, paddingBottom, marginTop, marginBottom } = getComputedStyle(row);
  const shape = { height, paddingTop, paddingBottom, marginTop, marginBottom };
  const none = Object.fromEntries(Object.keys(shape).map((side) => [side, "0px"]));
  await row.animate(
    [
      { ...shape, minHeight: "0px", overflow: "clip", opacity: 1 },
      { opacity: 0, offset: 0.5 },
      { ...none, minHeight: "0px", overflow: "clip", opacity: 0 },
    ],
    { duration, easing: "cubic-bezier(0.4, 0, 0.1, 1)", fill: "forwards" },
  ).finished;
}
