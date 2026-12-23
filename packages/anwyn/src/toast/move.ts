// Moves the messages to another place in the page without it showing. No React.

/** A move takes a popover out of the top layer, starts its entrances again and drops the focus. All undone here. */
export function moveStill(section: HTMLElement, go: () => void): void {
  const focused = document.activeElement;
  section.setAttribute("data-anwyn-still", "");
  go();
  if ("showPopover" in section && !section.hidden) section.showPopover();
  if ("getAnimations" in section) {
    for (const animation of section.getAnimations({ subtree: true })) {
      // The busy mark turns for ever, and has no end to go to.
      if (animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
    }
  }
  section.getBoundingClientRect(); // settled where it now is, before movement is allowed again
  section.removeAttribute("data-anwyn-still");
  if (focused instanceof HTMLElement && section.contains(focused)) focused.focus({ preventScroll: true });
}
