import { holding } from "./hold";
import { falling, RATE, type Landing } from "./landing";
import { heap, type Body } from "./physics";

/** Sent by the piece that lets everything fall once more. */
export const AGAIN = "drop-again";

function paint(els: HTMLElement[], bodies: Body[]): void {
  els.forEach((el, i) => {
    const { x, y, a } = bodies[i];
    el.style.transform = `translate(${String(x)}px, ${String(y)}px) rotate(${String(a)}rad) translate(-50%, -50%)`;
    el.style.opacity = "1";
  });
}
function find(seek: Landing["seek"]): number {
  let found = seek();
  while (found === undefined) found = seek();
  return found;
}

/** For whoever asked for less motion: the heap as it ends, and another each time it's asked for. */
export function lay(room: HTMLElement, { els, edges, dropped, seek }: Landing): () => void {
  const show = () => {
    const bodies = dropped(find(seek));
    const step = heap();
    const around = edges();
    for (let clock = 1; clock < 7 * RATE; clock++) step([...around, ...falling(bodies, clock)], 1 / RATE);
    paint(els, bodies);
  };
  show();
  room.addEventListener(AGAIN, show);
  return () => room.removeEventListener(AGAIN, show);
}

/** Lets the pieces fall, and lets a mouse throw them about. Costs nothing once they lie still. */
export function drop(room: HTMLElement, { els, edges, dropped, seek }: Landing): () => void {
  const step = heap();
  let around = edges();
  let attempt: number | undefined;
  let bodies = dropped(0);
  let clock = 0;
  let since = 0; // steps since it began to fall, or anyone last touched it
  const hand = holding(
    room,
    (el) => bodies[els.indexOf(el)],
    () => wake(),
  );

  const tick = () => {
    clock++;
    const held = hand.now();
    since = held ? 0 : since + 1;
    const here = falling(bodies, clock);
    if (held) {
      const { b } = held;
      b.vx = (held.x + held.dx - b.x) * 14;
      b.vy = (held.y + held.dy - b.y) * 14 - 2600 / RATE;
      b.va *= 0.9;
    }
    step([...around, ...here], 1 / RATE);
    // Long enough to have landed: what still creeps is brought to rest.
    if (since > 6 * RATE)
      for (const b of here) {
        b.vx *= 0.9;
        b.vy *= 0.9;
        b.va *= 0.9;
      }
  };

  let frame = 0;
  let last = 0;
  let owed = 0;
  let calm = 0;
  let rest = bodies.map((b) => ({ ...b }));
  const run = (now: number) => {
    // One try a frame, so nothing on the page waits for it.
    if (attempt === undefined) {
      attempt = seek();
      if (attempt !== undefined) bodies = dropped(attempt);
      last = now;
      frame = requestAnimationFrame(run);
      return;
    }
    owed = Math.min(owed + (now - last) / 1000, 0.05);
    last = now;
    for (; owed > 1 / RATE; owed -= 1 / RATE) tick();
    paint(els, bodies);
    // At rest once nothing has gone anywhere for a while. Its speed says little: gravity is always at work.
    const moves = bodies.some(
      (b, i) => Math.hypot(b.x - rest[i].x, b.y - rest[i].y) > 1.5 || Math.abs(b.a - rest[i].a) > 0.012,
    );
    if (hand.now() || moves || clock < 3 * RATE) {
      calm = 0;
      rest = bodies.map((b) => ({ ...b }));
    } else calm++;
    frame = calm > 30 ? 0 : requestAnimationFrame(run);
  };
  function wake() {
    calm = 0;
    since = 0;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  }
  wake();

  const seen = new ResizeObserver(() => {
    around = edges();
    wake();
  });
  seen.observe(room);
  const again = () => {
    clock = 0;
    hand.letGo();
    bodies = dropped(attempt ?? 0);
    wake();
  };
  room.addEventListener(AGAIN, again);
  return () => {
    cancelAnimationFrame(frame);
    seen.disconnect();
    hand.stop();
    room.removeEventListener(AGAIN, again);
  };
}
