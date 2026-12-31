/** How long a card must stay near before its demo starts, so a fast scroll past starts nothing. */
const SETTLED = 140;

const waiting: (() => void)[] = [];
let busy = false;

/** Safari has no requestIdleCallback. */
const whenFree = (run: () => void): void => {
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 600 });
  else setTimeout(run, 40);
};

function next(): void {
  const start = waiting.shift();
  busy = start !== undefined;
  if (!start) return;
  whenFree(() => {
    start();
    // Two frames for what it drew to be shown, before the one after it.
    requestAnimationFrame(() => requestAnimationFrame(next));
  });
}

/** Runs `start` once the browser is free, never together with another. The function returned calls it off. */
export function oneByOne(start: () => void): () => void {
  const timer = setTimeout(() => {
    waiting.push(start);
    if (!busy) next();
  }, SETTLED);
  return () => {
    clearTimeout(timer);
    const at = waiting.indexOf(start);
    if (at >= 0) waiting.splice(at, 1);
  };
}
