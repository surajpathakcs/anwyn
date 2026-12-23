// Pointer input: drag, long press on touch, and the throw on release.
import { DEG } from "../internal/math";
import { subscribeScrollFrame } from "../internal/scroll";
import { indexOf, limit, measure, readRect, writeTransform, type Desk } from "./layout";
import type { Motion } from "./motion";
import { REST_SPEED, REST_SPIN, clampThrow, swing, type Body } from "./toss";
import { createPointerTrail } from "./velocity";

export interface PointerInput {
  down: (e: PointerEvent) => void;
  move: (e: PointerEvent) => void;
  /** For pointerup, pointercancel and lostpointercapture. */
  end: (e: PointerEvent) => void;
  /** Lets go of the held photo, if there is one. */
  release: () => void;
  /** Moves the held photo after the pointer, one frame of `dt` seconds. False if nothing is held. */
  drag: (dt: number, now: number) => boolean;
  dispose: () => void;
}

/** `onPickUp` runs just before a pointer takes a photo. */
export function createPointerInput(desk: Desk, motion: Motion, onPickUp: () => void, wake: () => void): PointerInput {
  const { root, buttons, still } = desk;
  const { x, y, rot, vx, vy, spin, w, h, dirty } = desk.bodies;
  const body: Body = { x: 0, y: 0, rot: 0, vx: 0, vy: 0, spin: 0 };

  let heldIdx = -1;
  let heldId = -1;
  /** The grab point from the photo's centre, in the photo's own axes. */
  let gx = 0;
  let gy = 0;
  /** The pointer, in viewport px. */
  let cx = 0;
  let cy = 0;
  let unsubscribeScroll: (() => void) | null = null;
  const trail = createPointerTrail();

  let pendingIdx = -1;
  let pendingId = -1;
  let pendingX = 0;
  let pendingY = 0;
  let pendingTimer = 0;
  let lastTouchX = 0;
  let lastTouchY = 0;
  let touchBlocker: ((e: Event) => void) | null = null;

  const refreshRect = (): void => readRect(desk);

  function releaseScroll(): void {
    unsubscribeScroll?.();
    unsubscribeScroll = null;
  }

  function clearPending(): void {
    if (pendingTimer) clearTimeout(pendingTimer);
    pendingTimer = 0;
    pendingIdx = -1;
    pendingId = -1;
  }

  function dropTouchBlocker(): void {
    if (touchBlocker) root.removeEventListener("touchmove", touchBlocker);
    touchBlocker = null;
  }

  function pickUp(i: number, id: number, clientX: number, clientY: number, time: number, touch: boolean): void {
    onPickUp();
    measure(desk);
    readRect(desk);
    motion.startHold(i);
    heldIdx = i;
    heldId = id;
    cx = clientX;
    cy = clientY;
    trail.clear();
    // Where it began counts too: a flick can be a single move.
    trail.push(cx, cy, time);
    const dx = cx - desk.rectL - x[i];
    const dy = cy - desk.rectT - y[i];
    const a = rot[i] * DEG;
    const c = Math.cos(a);
    const s = Math.sin(a);
    gx = dx * c + dy * s;
    gy = -dx * s + dy * c;
    try {
      buttons[i].setPointerCapture(id);
    } catch {
      // The pointer is already gone; the release will follow.
    }
    unsubscribeScroll = subscribeScrollFrame(refreshRect);
    if (touch && !touchBlocker) {
      touchBlocker = (e) => {
        if (e.cancelable) e.preventDefault();
      };
      root.addEventListener("touchmove", touchBlocker, { passive: false });
    }
  }

  function release(t = performance.now()): void {
    const i = heldIdx;
    if (i < 0) return;
    // A quick hand lets go before the next frame: go the last stretch now.
    if (!still) drag(0, t);
    heldIdx = -1;
    heldId = -1;
    releaseScroll();
    dropTouchBlocker();
    trail.measure(t);
    motion.endHold(i);
    if (still) {
      vx[i] = vy[i] = spin[i] = 0;
      return;
    }
    const a = rot[i] * DEG;
    const c = Math.cos(a);
    const s = Math.sin(a);
    body.vx = trail.vx;
    body.vy = trail.vy;
    clampThrow(body);
    vx[i] = body.vx;
    vy[i] = body.vy;
    spin[i] = swing(gx * c - gy * s, gx * s + gy * c, trail.vx, trail.vy, 0.15 * Math.min(w[i], h[i]));
    if (Math.hypot(vx[i], vy[i]) > REST_SPEED || Math.abs(spin[i]) > REST_SPIN) {
      motion.startSlide(i);
    } else vx[i] = vy[i] = spin[i] = 0;
  }

  function drag(dt: number, now: number): boolean {
    if (heldIdx < 0) return false;
    const i = heldIdx;
    trail.measure(now);
    const a = rot[i] * DEG;
    let c = Math.cos(a);
    let s = Math.sin(a);
    const grx = gx * c - gy * s;
    const gry = gx * s + gy * c;
    const turn = still ? 0 : swing(grx, gry, trail.vx, trail.vy, 0.15 * Math.min(w[i], h[i]));
    rot[i] += turn * dt;
    c = Math.cos(rot[i] * DEG);
    s = Math.sin(rot[i] * DEG);
    x[i] = cx - desk.rectL - (gx * c - gy * s);
    y[i] = cy - desk.rectT - (gx * s + gy * c);
    limit(desk, i);
    spin[i] = turn;
    vx[i] = trail.vx;
    vy[i] = trail.vy;
    dirty[i] = 1;
    return true;
  }

  const down = (e: PointerEvent): void => {
    if (heldIdx >= 0 || pendingIdx >= 0 || !e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const i = indexOf(desk, e.target);
    if (i < 0) return;
    if (e.pointerType === "touch" && root.getAttribute("data-anwyn-touch") !== "drag") {
      pendingIdx = i;
      pendingId = e.pointerId;
      pendingX = e.clientX;
      pendingY = e.clientY;
      pendingTimer = window.setTimeout(() => {
        pendingTimer = 0;
        const idx = pendingIdx;
        const id = pendingId;
        if (idx < 0) return;
        pendingIdx = -1;
        pendingId = -1;
        pickUp(idx, id, lastTouchX, lastTouchY, performance.now(), true);
      }, 350);
      lastTouchX = e.clientX;
      lastTouchY = e.clientY;
      return;
    }
    pickUp(i, e.pointerId, e.clientX, e.clientY, e.timeStamp, e.pointerType === "touch");
  };

  const move = (e: PointerEvent): void => {
    if (pendingIdx >= 0 && e.pointerId === pendingId) {
      lastTouchX = e.clientX;
      lastTouchY = e.clientY;
      const dx = e.clientX - pendingX;
      const dy = e.clientY - pendingY;
      const d = Math.hypot(dx, dy);
      if (d >= 6 && Math.abs(dx) > Math.abs(dy)) {
        const idx = pendingIdx;
        const id = pendingId;
        clearPending();
        pickUp(idx, id, e.clientX, e.clientY, e.timeStamp, true);
      } else if (d >= 8) clearPending();
      return;
    }
    if (heldIdx < 0 || e.pointerId !== heldId) return;
    cx = e.clientX;
    cy = e.clientY;
    trail.push(cx, cy, e.timeStamp);
    if (still) {
      const i = heldIdx;
      const a = rot[i] * DEG;
      const c = Math.cos(a);
      const s = Math.sin(a);
      x[i] = cx - desk.rectL - (gx * c - gy * s);
      y[i] = cy - desk.rectT - (gx * s + gy * c);
      limit(desk, i);
      writeTransform(desk, i);
    } else wake();
  };

  const end = (e: PointerEvent): void => {
    if (pendingIdx >= 0 && e.pointerId === pendingId) {
      clearPending();
      return;
    }
    if (heldIdx >= 0 && e.pointerId === heldId) release(e.timeStamp);
  };

  return {
    down,
    move,
    end,
    release,
    drag,
    dispose() {
      clearPending();
      dropTouchBlocker();
      releaseScroll();
    },
  };
}
