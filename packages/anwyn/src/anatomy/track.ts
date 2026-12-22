// DOM: notices when an element moves on screen without a scroll or a resize (content above it grew).

export interface MoveWatch {
  /** Stops watching for 200ms after the last call (scrolling moves the element too; the scroll frame handles that). */
  pause(): void;
  /** Stops for good. */
  stop(): void;
}

/**
 * Calls `onMove` when `el` moves on screen for any reason other than a scroll or a resize. An
 * IntersectionObserver whose root margin hugs the element's current box fires when any move takes part
 * of the element outside that box.
 */
export function watchMove(el: Element, onMove: () => void): MoveWatch {
  let io: IntersectionObserver | null = null;
  let timer = 0;
  let stopped = false;
  const disarm = (): void => {
    io?.disconnect();
    io = null;
  };
  const arm = (threshold: number): void => {
    disarm();
    if (stopped) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const html = document.documentElement;
    const margin = `${-Math.floor(top)}px ${-Math.floor(html.clientWidth - (left + width))}px ${-Math.floor(html.clientHeight - (top + height))}px ${-Math.floor(left)}px`;
    let first = true;
    const seen = (entries: IntersectionObserverEntry[]): void => {
      const ratio = entries[entries.length - 1]?.intersectionRatio ?? 0;
      if (first) {
        first = false;
        // The browser's own ratio for "where it is now" becomes the line a move must cross.
        if (ratio > 0 && ratio !== threshold) arm(ratio);
        return;
      }
      onMove();
      arm(1);
    };
    try {
      io = new IntersectionObserver(seen, { root: document, rootMargin: margin, threshold });
    } catch {
      io = new IntersectionObserver(seen, { rootMargin: margin, threshold }); // browsers without a document root
    }
    io.observe(el);
  };
  const rearm = (): void => {
    timer = 0;
    arm(1);
  };
  arm(1);
  return {
    pause() {
      disarm();
      clearTimeout(timer);
      timer = window.setTimeout(rearm, 200);
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      disarm();
    },
  };
}
