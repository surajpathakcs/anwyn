// Per-photo state, one slot per photo in each array. Allocated once, when the table is made.

/** Values of `Bodies.film`. */
export const LATENT = 0;
export const QUEUED = 1;
export const DEVELOPING = 2;
export const DEVELOPED = 3;
export const ERROR = 4;

export type Bodies = ReturnType<typeof createBodies>;

export function createBodies(n: number) {
  return {
    x: new Float32Array(n),
    y: new Float32Array(n),
    rot: new Float32Array(n),
    vx: new Float32Array(n),
    vy: new Float32Array(n),
    spin: new Float32Array(n),
    lift: new Float32Array(n),
    liftT: new Float32Array(n),
    /** Where a keyboard glide is heading. */
    tx: new Float32Array(n),
    ty: new Float32Array(n),
    trot: new Float32Array(n),
    /** Development: seconds left in the queue, and seconds spent developing. */
    wait: new Float32Array(n),
    age: new Float32Array(n),
    homeX: new Float32Array(n),
    homeY: new Float32Array(n),
    w: new Float32Array(n),
    h: new Float32Array(n),
    jx: new Float32Array(n),
    jy: new Float32Array(n),
    baseRot: new Float32Array(n),
    z: new Float32Array(n),
    moved: new Uint8Array(n),
    sliding: new Uint8Array(n),
    gliding: new Uint8Array(n),
    dirty: new Uint8Array(n),
    film: new Uint8Array(n),
    /** Where a photo lay when the keyboard picked it up (Escape puts it back). */
    startX: new Float32Array(n),
    startY: new Float32Array(n),
    startRot: new Float32Array(n),
  };
}
