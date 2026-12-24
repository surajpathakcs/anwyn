// Moves the light and the card, and keeps them with their thing. No React.
import { createLoop } from "../internal/loop";
import { subscribeScrollFrame } from "../internal/scroll";
import { whenStill } from "../internal/still";
import { openingFor, PAD, placeCard, radiusFor, type Spot } from "./place";
import { settle } from "./spring";
import type { TourSide } from "./types";

export interface Parts {
  dialog: HTMLDialogElement;
  light: HTMLElement;
  card: HTMLElement;
  /** The card's contents, at their natural size. */
  body: HTMLElement;
}

export interface Light {
  /** Takes the light to a thing, or to nothing, from wherever it is now. */
  aim(thing: Element | null, side?: TourSide): void;
  /** Opens the light to the whole window. Resolves once it has gone. */
  leave(): Promise<void>;
  /** It's wanted again after all. */
  stay(): void;
  dispose(): void;
}

/** Frames it goes on looking after the last change, for a thing that's slow to set off. */
const PATIENCE = 8;

export function createLight({ dialog, light, card, body }: Parts, still: () => boolean): Light {
  // left, top, width, height, radius, card x, card y
  const goal = new Float64Array(7);
  const offset = new Float64Array(7);
  const speed = new Float64Array(7);
  let thing: Element | null = null;
  let wanted: TourSide | undefined;
  let placed: Spot["side"] | undefined;
  let aimed = false;
  let quiet = 0;

  const view = () => ({
    width: document.documentElement.clientWidth || window.innerWidth,
    height: document.documentElement.clientHeight || window.innerHeight,
  });
  /** Reads where everything should be. True if that has changed. */
  const measure = (retarget: boolean): boolean => {
    // A thing that has left the page keeps its last place.
    if (thing && !thing.isConnected) return false;
    const window_ = view();
    const rect = thing?.getBoundingClientRect() ?? null;
    const hole = openingFor(rect, window_);
    const size = { width: body.offsetWidth, height: Math.min(body.offsetHeight, window_.height - 24) };
    const rtl = getComputedStyle(dialog).direction === "rtl";
    const at = placeCard(thing ? hole : null, size, window_, wanted, rtl);
    const radius = thing && rect ? radiusFor(getComputedStyle(thing).borderTopLeftRadius, rect) : 0;
    const next = [hole.left, hole.top, hole.width, hole.height, radius, at.x, at.y];
    // The card changes sides while following: it glides there.
    const flipped = !retarget && placed !== undefined && placed !== at.side;
    let changed = false;
    for (let i = 0; i < 7; i++) {
      if (flipped && i > 4) offset[i] += goal[i] - next[i];
      if (Math.abs(goal[i] - next[i]) > 0.1) changed = true;
      goal[i] = next[i];
    }
    placed = at.side;
    return changed;
  };
  const draw = (): void => {
    const style = light.style;
    style.left = `${goal[0] + offset[0]}px`;
    style.top = `${goal[1] + offset[1]}px`;
    style.width = `${Math.max(0, goal[2] + offset[2])}px`;
    style.height = `${Math.max(0, goal[3] + offset[3])}px`;
    style.borderRadius = `${Math.max(0, goal[4] + offset[4])}px`;
    card.style.translate = `${goal[5] + offset[5]}px ${goal[6] + offset[6]}px`;
  };
  const rest = (): void => {
    offset.fill(0);
    speed.fill(0);
  };

  const loop = createLoop({
    step: (dt) => {
      quiet = measure(false) ? 0 : quiet + 1;
      if (still()) rest();
      const moving = settle(offset, speed, dt);
      draw();
      return moving || quiet < PATIENCE;
    },
  });
  const wake = (): void => {
    if (!aimed) return;
    quiet = 0;
    loop.wake();
  };
  const unscroll = subscribeScrollFrame(wake);
  const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(wake);
  // What we draw ourselves doesn't count as the page changing.
  const changes = new MutationObserver((records) => {
    if (records.some((record) => !dialog.contains(record.target))) wake();
  });
  changes.observe(document.body, { subtree: true, childList: true, attributes: true });
  const moves = ["transitionrun", "transitionend", "animationstart", "animationend"] as const;
  for (const name of moves) document.addEventListener(name, wake, true);

  return {
    aim(next, side) {
      // Where it is now. The first time, the whole window.
      const { width, height } = view();
      const from = aimed ? goal.map((value, i) => value + offset[i]) : null;
      thing = next;
      wanted = side;
      sizes?.disconnect();
      sizes?.observe(body);
      if (next) sizes?.observe(next);
      measure(true);
      const start = from ?? [-PAD, -PAD, width + PAD * 2, height + PAD * 2, 0, goal[5], goal[6] + PAD];
      aimed = true;
      if (still()) rest();
      else for (let i = 0; i < 7; i++) offset[i] = start[i] - goal[i];
      draw();
      wake();
    },
    async leave() {
      aimed = false;
      if (!still()) {
        const { width, height } = view();
        Object.assign(light.style, {
          left: `${-PAD}px`,
          top: `${-PAD}px`,
          width: `${width + PAD * 2}px`,
          height: `${height + PAD * 2}px`,
          borderRadius: "0px",
        });
      }
      // jsdom has no getAnimations.
      if ("getAnimations" in dialog) await whenStill(dialog);
    },
    stay() {
      aimed = true;
      wake();
    },
    dispose() {
      loop.dispose();
      unscroll();
      sizes?.disconnect();
      changes.disconnect();
      for (const name of moves) document.removeEventListener(name, wake, true);
    },
  };
}
