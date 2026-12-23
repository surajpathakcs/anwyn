/** Resolves once every transition and animation in `el` is over: at once if there are none, as with reduced motion. */
export const whenStill = async (el: Element): Promise<void> => {
  await Promise.allSettled(el.getAnimations({ subtree: true }).map((move) => move.finished));
};
