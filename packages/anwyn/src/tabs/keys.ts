// Which tab an arrow key goes to. Pure.

/** The index `key` moves to from `at`, round the ends, or null if it isn't a moving key. */
export function moveTo(key: string, at: number, count: number, rtl: boolean): number | null {
  const step = rtl ? -1 : 1;
  switch (key) {
    case "ArrowRight":
      return (at + step + count) % count;
    case "ArrowLeft":
      return (at - step + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
