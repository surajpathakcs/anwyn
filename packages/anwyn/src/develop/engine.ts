import { createLoop } from "../internal/loop";
import { DEVELOPED, DEVELOPING, ERROR } from "./bodies";
import { createDeveloping } from "./developing";
import { createKeyboardInput, type Announcement } from "./keyboard";
import { PHOTO, createDesk, measure, writeTransform } from "./layout";
import { remember, restorePlace, type Remembered } from "./memory";
import { createMotion } from "./motion";
import { createPointerInput } from "./pointer";
import type { Jitter } from "./scatter";
import type { DevelopState } from "./types";

export interface TableInit {
  root: HTMLElement;
  live: HTMLElement;
  keys: readonly string[];
  jitters: readonly Jitter[];
  uid: string;
  /** Milliseconds, already clamped. */
  duration: number;
  still: boolean;
  memory: Map<string, Remembered>;
  say(kind: Announcement, index: number): string;
  onState(word: DevelopState): void;
}

export interface Table {
  /** Re-reads the latent film colour (after a scheme change). */
  refreshColours(): void;
  dispose(): void;
}

const idle = (): void => undefined;
const NOOP: Table = { refreshColours: idle, dispose: idle };

/**
 * Everything that lives outside React for one table of photos: the development queue, the filters,
 * dragging, tossing and keyboard moves. One loop, typed arrays sized to the photo count, nothing allocated
 * per frame except the one transform string per moving photo.
 */
export function createTable(init: TableInit): Table {
  const { root, live, keys, jitters, uid, duration, still, memory } = init;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>(PHOTO));
  const n = Math.min(buttons.length, keys.length);
  const imgs: HTMLImageElement[] = [];
  for (let i = 0; i < n; i++) {
    const img = buttons[i].querySelector<HTMLImageElement>("img");
    if (!img) return NOOP;
    imgs.push(img);
  }

  // Listeners are removed one by one (an AbortSignal option is not accepted by every DOM implementation).
  const undo: (() => void)[] = [];
  function on<K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
  ): void {
    target.addEventListener(type, fn);
    undo.push(() => target.removeEventListener(type, fn));
  }

  const desk = createDesk(root, buttons, imgs, jitters, still);
  const { film, dirty } = desk.bodies;
  const wake = (): void => {
    loop?.wake();
  };
  const developing = createDeveloping({ desk, uid, duration, onState: (word) => init.onState(word), wake });
  const motion = createMotion(desk, wake);
  const pointer = createPointerInput(desk, motion, () => keyboard.drop(), wake);
  const keyboard = createKeyboardInput({
    desk,
    motion,
    live,
    say: (kind, i) => init.say(kind, i),
    releasePointer: () => pointer.release(),
    wake,
  });

  // --- the loop ---
  function step(dt: number, now: number): boolean {
    // 1. Development.
    let active = developing.step(dt);
    // 2. The photo held by a pointer.
    if (pointer.drag(dt, now)) active = true;
    // 3. Keyboard glide.
    if (keyboard.glide(dt)) active = true;
    // 4. Sliding.
    if (motion.stepSlides(dt)) active = true;
    // 5. Lift.
    if (motion.stepLift(dt)) active = true;
    // 6. One transform write per photo that changed.
    for (let i = 0; i < n; i++) {
      if (!dirty[i]) continue;
      dirty[i] = 0;
      writeTransform(desk, i);
    }
    return active;
  }

  const loop = still ? null : createLoop({ target: root, step });

  // --- setup ---
  developing.readLatent();
  measure(desk);
  for (let i = 0; i < n; i++) {
    const m = memory.get(keys[i]);
    if (!m) continue;
    restorePlace(desk, i, m);
    if (!still && duration > 0) {
      if (m.film === DEVELOPED || m.film === ERROR) {
        developing.setFilm(i, m.film);
      } else if (m.film === DEVELOPING) {
        developing.begin(i, m.age);
        wake();
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const img = imgs[i];
    on(img, "error", () => {
      img.style.filter = "";
      developing.setFilm(i, ERROR);
      developing.report();
    });
    if (still || duration === 0) {
      if (film[i] !== ERROR) developing.setFilm(i, DEVELOPED);
    }
  }

  const io = !still && duration > 0 && n > 0 ? developing.observe() : null;

  const ro = new ResizeObserver(() => measure(desk));
  ro.observe(root);

  on(root, "pointerdown", pointer.down);
  on(root, "pointermove", pointer.move);
  on(root, "pointerup", pointer.end);
  on(root, "pointercancel", pointer.end);
  on(root, "lostpointercapture", pointer.end);
  on(root, "keydown", keyboard.keydown);
  on(root, "click", keyboard.click);
  on(root, "focusout", keyboard.focusout);

  developing.report();

  return {
    refreshColours() {
      developing.readLatent();
      developing.repaint();
    },
    dispose() {
      undo.forEach((f) => f());
      io?.disconnect();
      ro.disconnect();
      loop?.dispose();
      pointer.dispose();
      remember(desk, keys, memory);
      for (let i = 0; i < n; i++) {
        const b = buttons[i];
        b.style.transform = "";
        b.style.zIndex = "";
        imgs[i].style.filter = "";
        b.removeAttribute("data-anwyn-held");
        b.setAttribute("aria-pressed", "false");
      }
    },
  };
}
