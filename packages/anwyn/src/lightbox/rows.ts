// Which photos share a row, from their shapes alone, so the server can lay them out. Pure: no DOM.

/**
 * Splits photos, in order, into rows whose ratios (width / height) add up as evenly as they can, about `perRow` to a
 * row. Even sums mean rows of nearly one height, and no photo left alone at the end.
 */
export function justify(ratios: readonly number[], perRow: number): number[][] {
  const n = ratios.length;
  if (n === 0) return [];
  const count = Math.min(n, Math.max(1, Math.round(n / Math.max(1, perRow))));
  const sums = [0];
  for (const ratio of ratios) sums.push(sums[sums.length - 1] + ratio);
  const share = sums[n] / count;
  // cost[i]: the least unevenness of the first i photos in the rows so far; cut: where each row began.
  let cost = sums.map((_, i) => (i === 0 ? 0 : Infinity));
  const cuts: number[][] = [];
  for (let row = 0; row < count; row++) {
    const next = sums.map(() => Infinity);
    const cut = sums.map(() => 0);
    for (let end = row + 1; end <= n; end++) {
      for (let start = row; start < end; start++) {
        const total = cost[start] + (sums[end] - sums[start] - share) ** 2;
        if (total < next[end]) {
          next[end] = total;
          cut[end] = start;
        }
      }
    }
    cost = next;
    cuts.push(cut);
  }
  const rows: number[][] = [];
  for (let row = count - 1, end = n; row >= 0; row--) {
    const start = cuts[row][end];
    rows.unshift(Array.from({ length: end - start }, (_, i) => start + i));
    end = start;
  }
  return rows;
}
