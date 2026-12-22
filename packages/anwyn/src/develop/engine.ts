import { readCssColours } from "../internal/colour";
import { createFixedStep, createLoop } from "../internal/loop";
import { DEG, clamp, damp } from "../internal/math";
import { subscribeScrollFrame } from "../internal/scroll";
import { LATENT_FALLBACK } from "./colours";
import { filmParams } from "./film";
import type { Jitter } from "./scatter";
import { REST_SPEED, REST_SPIN, boundsFor, clampThrow, slide, swing, type Body, type Bounds } from "./toss";

/** The root's lifecycle word (`data-anwyn-state`). */
export type DevelopState = "latent" | "developing" | "developed" | "still";

/** What survives a re-run of the engine (photos added or removed, duration changed), keyed by photo id. */
export interface Remembered {
  moved: boolean;
  /** Offset of the centre from its home slot, in px. */
  dx: number;
  dy: number;
  rot: number;
  z: number;
  film: number;
  age: number;
}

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
  say(kind: "pickedUp" | "putDown" | "putBack", index: number): string;
  onState(word: DevelopState): void;
}

export interface Table {
  /** Re-reads the latent film colour (after a scheme change). */
  refreshColours(): void;
  dispose(): void;
}

const LATENT = 0;
const QUEUED = 1;
const DEVELOPING = 2;
const DEVELOPED = 3;
const ERROR = 4;
const FILM_WORDS = ["latent", "latent", "developing", "developed", "error"] as const;

const LIFT_SCALE = 0.045;
const STAGGER = 0.7;
const RING = 6;
const PHOTO = ".anwyn-develop-photo";

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Sets one feFunc element's gamma parameters without building strings (jsdom has no animated numbers). */
function setFunc(fn: SVGElement, amp: number, exp: number, off: number): void {
  if ("amplitude" in fn) {
    const f = fn as SVGComponentTransferFunctionElement;
    f.amplitude.baseVal = amp;
    f.exponent.baseVal = exp;
    f.offset.baseVal = off;
  } else {
    fn.setAttribute("amplitude", String(amp));
    fn.setAttribute("exponent", String(exp));
    fn.setAttribute("offset", String(off));
  }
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
  const defs = root.querySelector(".anwyn-develop-defs");
  const funcs: SVGElement[] = [];
  if (defs) {
    const filters = defs.querySelectorAll("filter");
    for (let i = 0; i < n; i++) {
      const f = filters[i] as SVGElement | undefined;
      if (!f) continue;
      funcs.push(
        f.querySelector<SVGElement>("feFuncR") ?? f,
        f.querySelector<SVGElement>("feFuncG") ?? f,
        f.querySelector<SVGElement>("feFuncB") ?? f,
      );
    }
  }

  // Listeners are removed one by one (an AbortSignal option is not accepted by every DOM implementation).
  const undo: (() => void)[] = [];
  function on<K extends keyof HTMLElementEventMap>(target: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void): void {
    target.addEventListener(type, fn);
    undo.push(() => target.removeEventListener(type, fn));
  }

  // Per-photo state.
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const rot = new Float32Array(n);
  const vx = new Float32Array(n);
  const vy = new Float32Array(n);
  const spin = new Float32Array(n);
  const lift = new Float32Array(n);
  const liftT = new Float32Array(n);
  const tx = new Float32Array(n);
  const ty = new Float32Array(n);
  const trot = new Float32Array(n);
  const wait = new Float32Array(n);
  const age = new Float32Array(n);
  const homeX = new Float32Array(n);
  const homeY = new Float32Array(n);
  const w = new Float32Array(n);
  const h = new Float32Array(n);
  const jx = new Float32Array(n);
  const jy = new Float32Array(n);
  const baseRot = new Float32Array(n);
  const z = new Float32Array(n);
  const moved = new Uint8Array(n);
  const sliding = new Uint8Array(n);
  const gliding = new Uint8Array(n);
  const dirty = new Uint8Array(n);
  const film = new Uint8Array(n);
  const startX = new Float32Array(n);
  const startY = new Float32Array(n);
  const startRot = new Float32Array(n);

  const params = new Float32Array(9);
  const body: Body = { x: 0, y: 0, rot: 0, vx: 0, vy: 0, spin: 0 };
  const box: Bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  let tableW = 0;
  let tableH = 0;
  let rectL = 0;
  let rectT = 0;
  let top = n;
  let lr = LATENT_FALLBACK[0] / 255;
  let lg = LATENT_FALLBACK[1] / 255;
  let lb = LATENT_FALLBACK[2] / 255;
  const seconds = duration / 1000;

  let heldIdx = -1;
  let heldId = -1;
  let kbIdx = -1;
  let gx = 0;
  let gy = 0;
  let cx = 0;
  let cy = 0;
  let unsubscribeScroll: (() => void) | null = null;
  const ring = new Float64Array(RING * 3);
  let ringHead = 0;
  let ringCount = 0;
  let vX = 0;
  let vY = 0;

  let pendingIdx = -1;
  let pendingId = -1;
  let pendingX = 0;
  let pendingY = 0;
  let pendingTimer = 0;
  let lastTouchX = 0;
  let lastTouchY = 0;
  let touchBlocker: ((e: Event) => void) | null = null;

  let sinceStart = Infinity;
  let filmAcc = 0;
  let lastWord: DevelopState | null = null;

  // --- state word ---
  function report(): void {
    let word: DevelopState;
    if (still) word = "still";
    else {
      let all = true;
      let any = false;
      for (let i = 0; i < n; i++) {
        const f = film[i];
        if (f !== DEVELOPED && f !== ERROR) all = false;
        if (f !== LATENT) any = true;
      }
      word = all ? "developed" : any ? "developing" : "latent";
    }
    if (word === lastWord) return;
    lastWord = word;
    init.onState(word);
  }

  function setFilm(i: number, state: number): void {
    film[i] = state;
    buttons[i].setAttribute("data-anwyn-film", FILM_WORDS[state]);
  }

  // --- colours ---
  function readLatent(): void {
    const bytes = readCssColours(root, ["--anwyn-develop-latent"]);
    lr = (bytes ? bytes[0] : LATENT_FALLBACK[0]) / 255;
    lg = (bytes ? bytes[1] : LATENT_FALLBACK[1]) / 255;
    lb = (bytes ? bytes[2] : LATENT_FALLBACK[2]) / 255;
  }

  function writeFilm(i: number, u: number): void {
    filmParams(u, lr, lg, lb, params);
    const k = i * 3;
    if (funcs.length < k + 3) return;
    setFunc(funcs[k], params[0], params[1], params[2]);
    setFunc(funcs[k + 1], params[3], params[4], params[5]);
    setFunc(funcs[k + 2], params[6], params[7], params[8]);
  }

  // --- geometry ---
  function writeTransform(i: number): void {
    buttons[i].style.transform = `translate(${r2(x[i] - homeX[i])}px, ${r2(y[i] - homeY[i])}px) rotate(${r2(rot[i])}deg) scale(${r2(1 + LIFT_SCALE * lift[i])})`;
  }

  /** Bounds for photo i turned by `angle` degrees: its turned bounding box stays on the table. */
  function fit(i: number, angle: number): void {
    const a = angle * DEG;
    const c = Math.abs(Math.cos(a));
    const s = Math.abs(Math.sin(a));
    boundsFor(tableW, tableH, w[i] * c + h[i] * s, w[i] * s + h[i] * c, box);
  }

  function limit(i: number): void {
    fit(i, rot[i]);
    x[i] = clamp(x[i], box.minX, box.maxX);
    y[i] = clamp(y[i], box.minY, box.maxY);
  }

  function measure(): void {
    tableW = root.clientWidth;
    tableH = root.clientHeight;
    for (let i = 0; i < n; i++) {
      const b = buttons[i];
      const ox = x[i] - homeX[i];
      const oy = y[i] - homeY[i];
      w[i] = b.offsetWidth;
      h[i] = b.offsetHeight;
      homeX[i] = b.offsetLeft + w[i] / 2;
      homeY[i] = b.offsetTop + h[i] / 2;
      jx[i] = (jitters[i].jx / 100) * w[i];
      jy[i] = (jitters[i].jy / 100) * h[i];
      baseRot[i] = jitters[i].rot;
      if (moved[i]) {
        x[i] = homeX[i] + ox;
        y[i] = homeY[i] + oy;
        limit(i);
        writeTransform(i);
      } else {
        x[i] = homeX[i] + jx[i];
        y[i] = homeY[i] + jy[i];
        rot[i] = baseRot[i];
      }
    }
  }

  function readRect(): void {
    const r = root.getBoundingClientRect();
    rectL = r.left + root.clientLeft;
    rectT = r.top + root.clientTop;
  }

  function ensureMoved(i: number): void {
    if (!moved[i]) {
      moved[i] = 1;
      writeTransform(i);
    }
    z[i] = ++top;
    buttons[i].style.zIndex = String(top);
  }

  function indexOf(target: EventTarget | null): number {
    if (!(target instanceof Element)) return -1;
    const b = target.closest(PHOTO);
    if (!b || !root.contains(b)) return -1;
    const i = Number(b.getAttribute("data-anwyn-index"));
    return Number.isInteger(i) && i >= 0 && i < n && buttons[i] === b ? i : -1;
  }

  // --- development ---
  function begin(i: number, age0: number): void {
    sinceStart = 0;
    age[i] = age0;
    imgs[i].style.filter = `url(#${uid}-f${i})`;
    writeFilm(i, clamp(age0 / seconds));
    setFilm(i, DEVELOPING);
  }

  function finish(i: number): void {
    imgs[i].style.filter = "";
    setFilm(i, DEVELOPED);
  }

  function enqueue(i: number): void {
    let tail = -1;
    for (let j = 0; j < n; j++) if (film[j] === QUEUED && wait[j] > tail) tail = wait[j];
    wait[i] = tail >= 0 ? tail + STAGGER : Math.max(0, STAGGER - sinceStart);
    film[i] = QUEUED; // still shows latent
    report();
    wake();
  }

  // --- the loop ---
  const fixed = createFixedStep();
  function slideAll(step: number): void {
    for (let i = 0; i < n; i++) {
      if (!sliding[i]) continue;
      body.x = x[i];
      body.y = y[i];
      body.rot = rot[i];
      body.vx = vx[i];
      body.vy = vy[i];
      body.spin = spin[i];
      fit(i, rot[i]);
      const moving = slide(body, box, step);
      x[i] = body.x;
      y[i] = body.y;
      rot[i] = body.rot;
      vx[i] = body.vx;
      vy[i] = body.vy;
      spin[i] = body.spin;
      dirty[i] = 1;
      if (!moving) sliding[i] = 0;
    }
  }

  function pointerVelocity(now: number): void {
    vX = 0;
    vY = 0;
    if (ringCount < 2) return;
    const newest = (ringHead + RING - 1) % RING;
    const tN = ring[newest * 3 + 2];
    if (now - tN > 60) return;
    let oldest = newest;
    for (let k = 1; k < ringCount; k++) {
      const idx = (newest - k + RING) % RING;
      if (tN - ring[idx * 3 + 2] > 80) break;
      oldest = idx;
    }
    const span = tN - ring[oldest * 3 + 2];
    if (oldest === newest || span < 8) return;
    vX = ((ring[newest * 3] - ring[oldest * 3]) / span) * 1000;
    vY = ((ring[newest * 3 + 1] - ring[oldest * 3 + 1]) / span) * 1000;
  }

  function step(dt: number, now: number): boolean {
    let active = false;

    // 1. Development.
    sinceStart += dt;
    filmAcc += dt;
    const write = filmAcc >= 1 / 30;
    if (write) filmAcc = 0;
    let changed = false;
    for (let i = 0; i < n; i++) {
      const f = film[i];
      if (f === QUEUED) {
        wait[i] -= dt;
        if (wait[i] <= 0) {
          begin(i, 0);
          changed = true;
        }
        active = true;
      } else if (f === DEVELOPING) {
        age[i] += dt;
        const u = age[i] / seconds;
        if (u >= 1) {
          finish(i);
          changed = true;
        } else {
          if (write) writeFilm(i, u);
          active = true;
        }
      }
    }
    if (changed) report();

    // 2. The photo held by a pointer.
    if (heldIdx >= 0) {
      const i = heldIdx;
      active = true;
      pointerVelocity(now);
      const a = rot[i] * DEG;
      let c = Math.cos(a);
      let s = Math.sin(a);
      const grx = gx * c - gy * s;
      const gry = gx * s + gy * c;
      const turn = still ? 0 : swing(grx, gry, vX, vY, 0.15 * Math.min(w[i], h[i]));
      rot[i] += turn * dt;
      c = Math.cos(rot[i] * DEG);
      s = Math.sin(rot[i] * DEG);
      x[i] = cx - rectL - (gx * c - gy * s);
      y[i] = cy - rectT - (gx * s + gy * c);
      limit(i);
      spin[i] = turn;
      vx[i] = vX;
      vy[i] = vY;
      dirty[i] = 1;
    }

    // 3. Keyboard glide.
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

    // 4. Sliding.
    let anySliding = false;
    for (let i = 0; i < n; i++) if (sliding[i]) anySliding = true;
    if (anySliding) {
      fixed.advance(dt, slideAll);
      active = true;
    }

    // 5. Lift.
    for (let i = 0; i < n; i++) {
      if (lift[i] === liftT[i]) continue;
      lift[i] = damp(lift[i], liftT[i], 18, dt);
      if (Math.abs(lift[i] - liftT[i]) < 0.002) lift[i] = liftT[i];
      else active = true;
      dirty[i] = 1;
    }

    // 6. One transform write per photo that changed.
    for (let i = 0; i < n; i++) {
      if (!dirty[i]) continue;
      dirty[i] = 0;
      writeTransform(i);
    }
    return active;
  }

  const loop = still ? null : createLoop({ target: root, step });
  function wake(): void {
    loop?.wake();
  }
  /** Reduced motion: apply a change at once instead of through the loop. */
  function flush(i: number): void {
    writeTransform(i);
  }

  // --- photo-level moves ---
  function startHold(i: number): void {
    ensureMoved(i);
    sliding[i] = 0;
    gliding[i] = 0;
    vx[i] = 0;
    vy[i] = 0;
    spin[i] = 0;
    buttons[i].setAttribute("data-anwyn-held", "");
    liftT[i] = 1;
    if (still) {
      lift[i] = 1;
      flush(i);
    } else wake();
  }

  function endHold(i: number): void {
    buttons[i].removeAttribute("data-anwyn-held");
    liftT[i] = 0;
    if (still) {
      lift[i] = 0;
      flush(i);
    } else wake();
  }

  // --- pointer ---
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

  function pickUp(i: number, id: number, clientX: number, clientY: number, touch: boolean): void {
    if (kbIdx >= 0) putDownKeyboard(kbIdx, false);
    measure();
    readRect();
    startHold(i);
    heldIdx = i;
    heldId = id;
    cx = clientX;
    cy = clientY;
    ringHead = 0;
    ringCount = 0;
    const dx = cx - rectL - x[i];
    const dy = cy - rectT - y[i];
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
    unsubscribeScroll = subscribeScrollFrame(readRect);
    if (touch && !touchBlocker) {
      touchBlocker = (e) => {
        if (e.cancelable) e.preventDefault();
      };
      root.addEventListener("touchmove", touchBlocker, { passive: false });
    }
  }

  function release(): void {
    const i = heldIdx;
    if (i < 0) return;
    heldIdx = -1;
    heldId = -1;
    releaseScroll();
    dropTouchBlocker();
    const t = performance.now();
    pointerVelocity(t);
    endHold(i);
    if (still || ringCount === 0) {
      vx[i] = vy[i] = spin[i] = 0;
      return;
    }
    const a = rot[i] * DEG;
    const c = Math.cos(a);
    const s = Math.sin(a);
    body.vx = vX;
    body.vy = vY;
    clampThrow(body);
    vx[i] = body.vx;
    vy[i] = body.vy;
    spin[i] = swing(gx * c - gy * s, gx * s + gy * c, vX, vY, 0.15 * Math.min(w[i], h[i]));
    if (Math.hypot(vx[i], vy[i]) > REST_SPEED || Math.abs(spin[i]) > REST_SPIN) {
      sliding[i] = 1;
      fixed.reset();
      wake();
    } else vx[i] = vy[i] = spin[i] = 0;
  }

  const onPointerDown = (e: PointerEvent): void => {
    if (heldIdx >= 0 || pendingIdx >= 0 || !e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const i = indexOf(e.target);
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
        pickUp(idx, id, lastTouchX, lastTouchY, true);
      }, 350);
      lastTouchX = e.clientX;
      lastTouchY = e.clientY;
      return;
    }
    pickUp(i, e.pointerId, e.clientX, e.clientY, e.pointerType === "touch");
  };
  const onPointerMove = (e: PointerEvent): void => {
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
        pickUp(idx, id, e.clientX, e.clientY, true);
      } else if (d >= 8) clearPending();
      return;
    }
    if (heldIdx < 0 || e.pointerId !== heldId) return;
    cx = e.clientX;
    cy = e.clientY;
    const o = ringHead * 3;
    ring[o] = cx;
    ring[o + 1] = cy;
    ring[o + 2] = performance.now();
    ringHead = (ringHead + 1) % RING;
    if (ringCount < RING) ringCount++;
    if (still) {
      const i = heldIdx;
      const a = rot[i] * DEG;
      const c = Math.cos(a);
      const s = Math.sin(a);
      x[i] = cx - rectL - (gx * c - gy * s);
      y[i] = cy - rectT - (gx * s + gy * c);
      limit(i);
      flush(i);
    } else wake();
  };

  const onPointerEnd = (e: PointerEvent): void => {
    if (pendingIdx >= 0 && e.pointerId === pendingId) {
      clearPending();
      return;
    }
    if (heldIdx >= 0 && e.pointerId === heldId) release();
  };

  // --- keyboard ---
  function pickUpKeyboard(i: number): void {
    if (heldIdx >= 0) release();
    measure();
    startHold(i);
    kbIdx = i;
    startX[i] = tx[i] = x[i];
    startY[i] = ty[i] = y[i];
    startRot[i] = trot[i] = rot[i];
    buttons[i].setAttribute("aria-pressed", "true");
    live.textContent = init.say("pickedUp", i);
  }

  function putDownKeyboard(i: number, announce: boolean, kind: "putDown" | "putBack" = "putDown"): void {
    kbIdx = -1;
    buttons[i].setAttribute("aria-pressed", "false");
    endHold(i);
    if (announce) live.textContent = init.say(kind, i);
  }

  /** Moves photo i to its target. `keep`: the target is where it lay before (Escape), so it isn't clamped. */
  function glideTo(i: number, keep = false): void {
    if (!keep) {
      fit(i, trot[i]);
      tx[i] = clamp(tx[i], box.minX, box.maxX);
      ty[i] = clamp(ty[i], box.minY, box.maxY);
    }
    if (still) {
      x[i] = tx[i];
      y[i] = ty[i];
      rot[i] = trot[i];
      flush(i);
    } else {
      gliding[i] = 1;
      wake();
    }
  }

  const onKeyDown = (e: KeyboardEvent): void => {
    const i = indexOf(e.target);
    if (i < 0 || i !== kbIdx) return;
    if (e.key === "Escape") {
      e.preventDefault();
      tx[i] = startX[i];
      ty[i] = startY[i];
      trot[i] = startRot[i];
      putDownKeyboard(i, true, "putBack");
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
  };

  const onClick = (e: MouseEvent): void => {
    if (e.detail !== 0) return;
    const i = indexOf(e.target);
    if (i < 0) return;
    if (kbIdx === i) putDownKeyboard(i, true);
    else pickUpKeyboard(i);
  };

  const onFocusOut = (e: FocusEvent): void => {
    const i = indexOf(e.target);
    if (i >= 0 && i === kbIdx) putDownKeyboard(i, false);
  };

  // --- setup ---
  readLatent();
  measure();
  for (let i = 0; i < n; i++) {
    const m = memory.get(keys[i]);
    if (!m) continue;
    if (m.moved) {
      moved[i] = 1;
      x[i] = homeX[i] + m.dx;
      y[i] = homeY[i] + m.dy;
      rot[i] = m.rot;
      z[i] = m.z;
      top = Math.max(top, m.z);
      buttons[i].style.zIndex = String(m.z);
      limit(i);
      writeTransform(i);
    }
    if (!still && duration > 0) {
      if (m.film === DEVELOPED || m.film === ERROR) {
        setFilm(i, m.film);
      } else if (m.film === DEVELOPING) {
        begin(i, m.age);
        wake();
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const img = imgs[i];
    on(img, "error", () => {
      img.style.filter = "";
      setFilm(i, ERROR);
      report();
    });
    if (still || duration === 0) {
      if (film[i] !== ERROR) setFilm(i, DEVELOPED);
    }
  }

  let io: IntersectionObserver | null = null;
  if (!still && duration > 0 && n > 0) {
    io = new IntersectionObserver(
      (entries) => {
        const seen: number[] = [];
        for (const entry of entries) {
          const big = entry.intersectionRatio >= 0.6;
          if (!big && !(entry.isIntersecting && entry.intersectionRect.height >= 0.5 * (entry.rootBounds?.height ?? Infinity))) continue;
          const i = Number(entry.target.getAttribute("data-anwyn-index"));
          if (!Number.isInteger(i) || i < 0 || i >= n || film[i] !== LATENT) continue;
          io?.unobserve(entry.target);
          seen.push(i);
        }
        seen.sort((a, b) => a - b);
        for (const i of seen) enqueue(i);
      },
      { threshold: [0, 0.6] },
    );
    for (let i = 0; i < n; i++) if (film[i] === LATENT) io.observe(buttons[i]);
  }

  const ro = new ResizeObserver(() => measure());
  ro.observe(root);

  on(root, "pointerdown", onPointerDown);
  on(root, "pointermove", onPointerMove);
  on(root, "pointerup", onPointerEnd);
  on(root, "pointercancel", onPointerEnd);
  on(root, "lostpointercapture", onPointerEnd);
  on(root, "keydown", onKeyDown);
  on(root, "click", onClick);
  on(root, "focusout", onFocusOut);

  report();

  return {
    refreshColours() {
      readLatent();
      for (let i = 0; i < n; i++) if (film[i] === DEVELOPING) writeFilm(i, clamp(age[i] / seconds));
    },
    dispose() {
      undo.forEach((f) => f());
      io?.disconnect();
      ro.disconnect();
      loop?.dispose();
      clearPending();
      dropTouchBlocker();
      releaseScroll();
      memory.clear();
      for (let i = 0; i < n; i++) {
        memory.set(keys[i], {
          moved: moved[i] === 1,
          dx: x[i] - homeX[i],
          dy: y[i] - homeY[i],
          rot: rot[i],
          z: z[i],
          film: film[i] === QUEUED ? LATENT : film[i],
          age: age[i],
        });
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
