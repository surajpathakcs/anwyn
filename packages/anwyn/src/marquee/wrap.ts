// Going round: where an offset lands inside one group, and how many groups fill the window. Pure.

/** `offset` brought into 0 up to `size`, from either side. 0 while the size isn't known. */
export function wrap(offset: number, size: number): number {
  if (size <= 0) return 0;
  const at = offset % size;
  return at < 0 ? at + size : at;
}

/** How many groups of `size` px leave no hole in a window `view` px long: at least two, and never more than 40. */
export function copiesFor(view: number, size: number): number {
  return size > 0 ? Math.min(40, Math.max(2, Math.ceil(view / size) + 1)) : 2;
}
