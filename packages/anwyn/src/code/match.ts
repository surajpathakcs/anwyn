// Past this the table would cost more than the movement is worth.
const MAX_CELLS = 4_000_000;
const MAX_LINES = 400;

const isBlank = (line: string | undefined): boolean => line?.trim() === "";

/** Pairs of indexes along the longest run the two lists share, in order. */
function common(a: readonly string[], b: readonly string[]): [number, number][] {
  const pairs: [number, number][] = [];
  let start = 0;
  let endA = a.length;
  let endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) pairs.push([start, start++]);
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const rows = endA - start;
  const cols = endB - start;
  if (rows > 0 && cols > 0 && rows * cols <= MAX_CELLS) {
    const width = cols + 1;
    // Each cell holds the length shared from there to the end.
    const table = new Int32Array((rows + 1) * width);
    const get = (i: number, j: number): number => table[i * width + j] ?? 0;
    for (let i = rows - 1; i >= 0; i--) {
      const line = a[start + i];
      for (let j = cols - 1; j >= 0; j--) {
        table[i * width + j] = line === b[start + j] ? get(i + 1, j + 1) + 1 : Math.max(get(i + 1, j), get(i, j + 1));
      }
    }
    for (let i = 0, j = 0; i < rows && j < cols;) {
      if (a[start + i] === b[start + j]) pairs.push([start + i++, start + j++]);
      else if (get(i + 1, j) >= get(i, j + 1)) i++;
      else j++;
    }
  }

  for (let i = endA, j = endB; i < a.length; i++, j++) pairs.push([i, j]);
  return pairs;
}

/** The lines that have something on them, with where each one was. */
function written(lines: readonly string[]): { at: number[]; text: string[] } {
  const at: number[] = [];
  const text: string[] = [];
  lines.forEach((line, index) => {
    if (isBlank(line)) return;
    at.push(index);
    text.push(line);
  });
  return { at, text };
}

/** For each line of `after`, the line of `before` it came from, or -1. Never crosses over. */
export function matchLines(before: readonly string[], after: readonly string[]): number[] {
  const from = after.map(() => -1);
  const was = written(before);
  const is = written(after);
  const anchors = common(was.text, is.text).map(([i, j]): [number, number] => [was.at[i] ?? 0, is.at[j] ?? 0]);

  // Between two exact matches, a line that was only indented differently is still itself.
  let lastI = -1;
  let lastJ = -1;
  for (const [i, j] of [...anchors, [before.length, after.length] as const]) {
    const gapWas = written(before.slice(lastI + 1, i));
    const gapIs = written(after.slice(lastJ + 1, j));
    const trimmed = (line: string): string => line.trimStart();
    for (const [x, y] of common(gapWas.text.map(trimmed), gapIs.text.map(trimmed))) {
      from[lastJ + 1 + (gapIs.at[y] ?? 0)] = lastI + 1 + (gapWas.at[x] ?? 0);
    }
    if (j < after.length) from[j] = i;
    lastI = i;
    lastJ = j;
  }

  // A blank line only goes along with a neighbour, so it never flies across the block.
  // The two ends of the block count as neighbours.
  let floor = -1;
  for (let j = 0; j < after.length; j++) {
    const above = j === 0 ? -1 : (from[j - 1] ?? -1);
    let ceiling = before.length;
    if (from[j] === -1 && isBlank(after[j]) && (j === 0 || above >= 0)) {
      for (let k = j + 1; k < after.length; k++) {
        const next = from[k] ?? -1;
        if (next < 0) continue;
        ceiling = next;
        break;
      }
      const i = above + 1;
      if (i > floor && i < ceiling && isBlank(before[i])) from[j] = i;
    }
    floor = Math.max(floor, from[j] ?? -1);
  }
  let roof = before.length;
  for (let j = after.length - 1; j >= 0; j--) {
    const below = j === after.length - 1 ? before.length : (from[j + 1] ?? -1);
    if (from[j] === -1 && isBlank(after[j]) && below > 0) {
      let under = -1;
      for (let k = j - 1; k >= 0 && under < 0; k--) under = from[k] ?? -1;
      const i = below - 1;
      if (i > under && i < roof && isBlank(before[i])) from[j] = i;
    }
    const here = from[j] ?? -1;
    if (here >= 0) roof = here;
  }
  return from;
}

/** Whether sliding the lines would explain the change better than a cross-fade. */
export function worthMoving(before: readonly string[], after: readonly string[], from: readonly number[]): boolean {
  if (before.length > MAX_LINES || after.length > MAX_LINES) return false;
  if (before.length === after.length && before.every((line, i) => line === after[i])) return false;
  const count = (lines: readonly string[]): number => lines.filter((l) => !isBlank(l)).length;
  const matched = after.filter((line, j) => !isBlank(line) && (from[j] ?? -1) >= 0).length;
  return matched * 3 >= Math.max(count(before), count(after));
}
