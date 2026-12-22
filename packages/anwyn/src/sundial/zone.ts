export interface Zone {
  /** False when the time zone was unknown and mean solar time is used. */
  readonly valid: boolean;
  /** Minutes the place's clocks are ahead of UTC at `ms`. */
  offset(ms: number): number;
  /** The UTC ms of the local midnight that starts the local day containing `ms`. */
  dayStart(ms: number): number;
  /** The UTC ms of the next local midnight after `dayStartMs`. */
  dayEnd(dayStartMs: number): number;
  /** The UTC ms when the wall clock reads `minutes` after midnight on the day starting at `dayStartMs`. */
  at(dayStartMs: number, minutes: number): number;
  /** Minutes after local midnight shown by the wall clock at `ms` (0..1439). */
  minutes(ms: number): number;
}

/** Time-zone arithmetic through Intl. Unknown zones fall back to mean solar time for the longitude. */
export function makeZone(timeZone: string, longitude: number): Zone {
  let parts: Intl.DateTimeFormat | null = null;
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
  } catch {
    parts = null;
  }
  const solar = Math.round(longitude * 4);
  const offset = (ms: number): number => {
    if (!parts) return solar;
    let y = 0;
    let mo = 0;
    let d = 0;
    let h = 0;
    let mi = 0;
    let s = 0;
    for (const p of parts.formatToParts(ms)) {
      const v = Number(p.value);
      if (p.type === "year") y = v;
      else if (p.type === "month") mo = v;
      else if (p.type === "day") d = v;
      else if (p.type === "hour") h = v === 24 ? 0 : v;
      else if (p.type === "minute") mi = v;
      else if (p.type === "second") s = v;
    }
    const wall = Date.UTC(y, mo - 1, d, h, mi, s);
    return Math.round((wall - (ms - (((ms % 1000) + 1000) % 1000))) / 60000);
  };
  const dayStart = (ms: number): number => {
    const off = offset(ms);
    const local = ms + off * 60000;
    const midnight = local - (((local % 86400000) + 86400000) % 86400000);
    let guess = midnight - off * 60000;
    const off2 = offset(guess);
    if (off2 !== off) guess = midnight - off2 * 60000;
    return guess;
  };
  const at = (start: number, minutes: number): number => {
    const guess = start + minutes * 60000;
    return guess + (offset(start) - offset(guess)) * 60000;
  };
  return {
    valid: parts !== null,
    offset,
    dayStart,
    dayEnd: (start) => dayStart(start + 26 * 3600000),
    at,
    minutes: (ms) => {
      const local = ms + offset(ms) * 60000;
      return Math.floor((((local % 86400000) + 86400000) % 86400000) / 60000);
    },
  };
}
