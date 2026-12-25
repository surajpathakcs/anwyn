// Which cells hold something that was refused, and the next of them to look at.
import { useMemo } from "react";
import type { Grid } from "./use-grid";

interface Spot {
  row: number;
  col: number;
}

export function useRefused<Row>({ marks, places, columns, at }: Grid<Row>): {
  refused: Spot[];
  next: Spot | undefined;
} {
  const refused = useMemo(() => {
    const found: Spot[] = [];
    for (const [name, row] of marks) {
      const index = places.index.get(name);
      if (index === undefined || places.doubled.has(name)) continue;
      columns.forEach((one, col) => row[one.id]?.refused && found.push({ row: index, col }));
    }
    return found.sort((a, b) => a.row - b.row || a.col - b.col);
  }, [marks, places, columns]);
  /** After the cell with the keys, and round again. */
  const next = refused.find(({ row, col }) => row > at.row || (row === at.row && col > at.col)) ?? refused.at(0);
  return { refused, next };
}
