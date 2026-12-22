type Listener = () => void;

interface Entry {
  read: Listener;
  write: Listener | undefined;
}

// Shared by every instance on the page: one scroll and one resize listener, one rAF per frame.
// Created on first subscribe, removed on last unsubscribe; never touched on the server.
let entries: Set<Entry> | null = null;
let raf = 0;
const read = (entry: Entry): void => entry.read();
const write = (entry: Entry): void => entry.write?.();
const run = (): void => {
  raf = 0;
  // Every instance reads layout first, then every instance writes, so reads never follow writes.
  entries?.forEach(read);
  entries?.forEach(write);
};
const request = (): void => {
  if (!raf) raf = requestAnimationFrame(run);
};

/**
 * Calls `listener` once per animation frame in which the page (or any scroll container, via capture)
 * scrolled or the window resized, and once right after subscribing. Returns an unsubscribe function.
 * With `write`, the frame runs in two phases: every subscriber's `listener` (reads layout), then every
 * subscriber's `write` (writes styles). Use it when you write styles that others could read back.
 */
export function subscribeScrollFrame(listener: Listener, write?: Listener): () => void {
  if (!entries) {
    entries = new Set();
    window.addEventListener("scroll", request, { passive: true, capture: true });
    window.addEventListener("resize", request, { passive: true });
  }
  const entry: Entry = { read: listener, write };
  entries.add(entry);
  request();
  return () => {
    if (!entries) return;
    entries.delete(entry);
    if (entries.size) return;
    window.removeEventListener("scroll", request, { capture: true });
    window.removeEventListener("resize", request);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    entries = null;
  };
}
