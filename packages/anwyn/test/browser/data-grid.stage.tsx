import { useState, type ReactNode } from "react";
import { DataGrid, type GridChange, type GridColumn } from "../../dist/data-grid.js";

interface Row {
  id: string;
  [column: string]: string | number | boolean | null;
}
interface StageProps {
  rows?: number;
  months?: number;
  /** Every save is turned down a moment later. */
  refuse?: boolean;
  dir?: "rtl";
  height?: number;
}

const make = (rows: number, months: number): Row[] =>
  Array.from({ length: rows }, (_, i) => ({
    id: `Room ${i}`,
    ...Object.fromEntries(Array.from({ length: months }, (_, m) => [`m${m}`, 10 * (i + 1) + m])),
    view: "sea",
    open: true,
  }));
const columnsFor = (months: number): GridColumn<Row>[] => [
  { id: "id", header: "Room", editable: false },
  ...Array.from({ length: months }, (_, m): GridColumn<Row> => ({ id: `m${m}`, header: `Month ${m}`, kind: "number" })),
  {
    ...{ id: "view", header: "View", kind: "choice" },
    options: [
      { value: "sea", label: "The sea" },
      { value: "hill", label: "The hill" },
    ],
  },
  { id: "open", header: "Open", kind: "check" },
];

export function Stage({ rows: count = 20, months = 6, refuse = false, dir, height = 320 }: StageProps): ReactNode {
  const [rows, setRows] = useState(() => make(count, months));
  const [columns] = useState(() => columnsFor(months));
  const [acts, setActs] = useState<string[]>([]);
  const change = (changes: readonly GridChange[]): unknown => {
    const said = changes.map(({ key, column, to }) => `${key}.${column}=${String(to)}`).join(" ");
    setActs((now) => [...now, said]);
    if (refuse) return new Promise((_, no) => setTimeout(() => no(new Error("No connection")), 150));
    const by = new Map<string, Record<string, unknown>>();
    for (const { key, column, to } of changes) by.set(key, { ...by.get(key), [column]: to });
    setRows((now) => now.map((row) => (by.has(row.id) ? { ...row, ...(by.get(row.id) as Partial<Row>) } : row)));
    return undefined;
  };
  return (
    <div dir={dir}>
      <DataGrid
        label="Rates"
        locale="en-GB"
        style={{ maxHeight: height }}
        columns={columns}
        rows={rows}
        keyOf={(row) => row.id}
        onChange={change}
      />
      <p data-testid="acts">{acts.join(" | ")}</p>
      <button type="button" onClick={() => setRows((now) => [{ ...now[0], id: `New ${now.length}` }, ...now])}>
        A row on top
      </button>
    </div>
  );
}
