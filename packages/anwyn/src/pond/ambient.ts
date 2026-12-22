/** Ambient drops: small ones that land by themselves now and then. */

export interface Ambient {
  /** Starts or stops the drops to match whether they're wanted right now. */
  sync: () => void;
  disarm: () => void;
}

/** `canAmbient` says whether drops are wanted right now; `rain` lands one. */
export function createAmbient(canAmbient: () => boolean, rain: () => void): Ambient {
  let ambientTimer = 0;
  const disarm = (): void => {
    clearTimeout(ambientTimer);
    ambientTimer = 0;
  };
  const arm = (): void => {
    if (ambientTimer || !canAmbient()) return;
    ambientTimer = window.setTimeout(fire, 1600 + 2600 * Math.random());
  };
  function fire(): void {
    ambientTimer = 0;
    if (!canAmbient()) return;
    rain();
    arm();
  }
  const sync = (): void => {
    if (canAmbient()) arm();
    else disarm();
  };
  return { sync, disarm };
}
