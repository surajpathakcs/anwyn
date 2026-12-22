// Keyboard input: pick a photo up, nudge and turn it, put it down or back.
import { clamp, damp } from "../internal/math";
import { fit, indexOf, measure, writeTransform, type Desk } from "./layout";
import type { Motion } from "./motion";

/** Which announcement to read out. */
export type Announcement = "pickedUp" | "putDown" | "putBack";

export interface KeyboardInit {
  desk: Desk;
  motion: Motion;
  /** The live region. */
  live: HTMLElement;
  say: (kind: Announcement, index: number) => string;
  /** Lets go of a photo a pointer holds. */
  releasePointer: () => void;
  wake: () => void;
}

export interface KeyboardInput {
  keydown: (e: KeyboardEvent) => void;
  click: (e: MouseEvent) => void;
  focusout: (e: FocusEvent) => void;
  /** Puts down the photo held by the keyboard, if there is one, without announcing it. */
  drop: () => void;
  /** Eases photos towards their keyboard targets. True if any was on its way. */
  glide: (dt: number) => boolean;
}

export function createKeyboardInput({ desk, motion, live, say, releasePointer, wake }: KeyboardInit): KeyboardInput {
  const { buttons, n, still, box } = desk;
  const { x, y, rot, tx, ty, trot, startX, startY, startRot, gliding, dirty } = desk.bodies;
  let kbIdx = -1;

  function pickUp(i: number): void {
    releasePointer();
    measure(desk);
    motion.startHold(i);
    kbIdx = i;
    startX[i] = tx[i] = x[i];
    startY[i] = ty[i] = y[i];
    startRot[i] = trot[i] = rot[i];
    buttons[i].setAttribute("aria-pressed", "true");
    live.textContent = say("pickedUp", i);
  }

  function putDown(i: number, announce: boolean, kind: "putDown" | "putBack" = "putDown"): void {
    kbIdx = -1;
    buttons[i].setAttribute("aria-pressed", "false");
    motion.endHold(i);
    if (announce) live.textContent = say(kind, i);
  }

  /** Moves photo i to its target. `keep`: the target is where it lay before (Escape), so it isn't clamped. */
  function glideTo(i: number, keep = false): void {
    if (!keep) {
      fit(desk, i, trot[i]);
      tx[i] = clamp(tx[i], box.minX, box.maxX);
      ty[i] = clamp(ty[i], box.minY, box.maxY);
    }
    if (still) {
      x[i] = tx[i];
      y[i] = ty[i];
      rot[i] = trot[i];
      writeTransform(desk, i);
    } else {
      gliding[i] = 1;
      wake();
    }
  }

  return {
    keydown(e) {
      const i = indexOf(desk, e.target);
      if (i < 0 || i !== kbIdx) return;
      if (e.key === "Escape") {
        e.preventDefault();
        tx[i] = startX[i];
        ty[i] = startY[i];
        trot[i] = startRot[i];
        putDown(i, true, "putBack");
        glideTo(i, true);
        return;
      }
      const reach = e.shiftKey ? 64 : 16;
      switch (e.key) {
        case "ArrowLeft":
          tx[i] -= reach;
          break;
        case "ArrowRight":
          tx[i] += reach;
          break;
        case "ArrowUp":
          ty[i] -= reach;
          break;
        case "ArrowDown":
          ty[i] += reach;
          break;
        case "r":
        case "R":
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          trot[i] += e.shiftKey ? -5 : 5;
          break;
        default:
          return;
      }
      e.preventDefault();
      glideTo(i);
    },
    click(e) {
      if (e.detail !== 0) return;
      const i = indexOf(desk, e.target);
      if (i < 0) return;
      if (kbIdx === i) putDown(i, true);
      else pickUp(i);
    },
    focusout(e) {
      const i = indexOf(desk, e.target);
      if (i >= 0 && i === kbIdx) putDown(i, false);
    },
    drop() {
      if (kbIdx >= 0) putDown(kbIdx, false);
    },
    glide(dt) {
      let active = false;
      for (let i = 0; i < n; i++) {
        if (!gliding[i]) continue;
        active = true;
        x[i] = damp(x[i], tx[i], 22, dt);
        y[i] = damp(y[i], ty[i], 22, dt);
        rot[i] = damp(rot[i], trot[i], 22, dt);
        if (Math.abs(x[i] - tx[i]) < 0.05 && Math.abs(y[i] - ty[i]) < 0.05 && Math.abs(rot[i] - trot[i]) < 0.05) {
          x[i] = tx[i];
          y[i] = ty[i];
          rot[i] = trot[i];
          gliding[i] = 0;
        }
        dirty[i] = 1;
      }
      return active;
    },
  };
}
