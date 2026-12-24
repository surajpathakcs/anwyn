// Keeps something open beside what it belongs to, and says when that has left the view. No React.
import { subscribeScrollFrame } from "./scroll";

interface Beside {
  /** What it stands beside. */
  anchor: HTMLElement;
  panel: HTMLElement;
  /** Puts it in place. */
  lay: () => void;
  /** The anchor has left the view. */
  onAway: () => void;
}

/** Calls `lay` at once, then again whenever anything moves. Returns a way to stop. */
export function followAnchor({ anchor, panel, lay, onAway }: Beside): () => void {
  lay();
  const stopFollowing = subscribeScrollFrame(lay);
  const sizes = new ResizeObserver(lay);
  for (const el of [anchor, panel, document.body]) sizes.observe(el);

  // It may start out of sight, when it's opened by the app. Only leaving counts.
  let seen = false;
  const sight = new IntersectionObserver((entries) => {
    const inView = entries[entries.length - 1].isIntersecting;
    if (seen && !inView && !isTyping([panel, anchor])) onAway();
    seen = seen || inView;
  });
  sight.observe(anchor);

  return () => {
    stopFollowing();
    sizes.disconnect();
    sight.disconnect();
  };
}

/** The window without its scrollbars. */
export function viewSize(): { width: number; height: number } {
  const page = document.documentElement;
  return { width: page.clientWidth || window.innerWidth, height: page.clientHeight || window.innerHeight };
}

/** A phone moves the page out of the way of its keyboard, and the anchor with it. */
function isTyping(places: readonly HTMLElement[]): boolean {
  const at = document.activeElement;
  return (
    at !== null &&
    window.matchMedia("(pointer: coarse)").matches &&
    places.some((el) => el.contains(at)) &&
    at.matches('input:not([type="range"]), textarea, [contenteditable]')
  );
}
