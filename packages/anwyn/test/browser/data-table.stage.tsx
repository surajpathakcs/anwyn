import { useMemo, useRef, useState } from "react";
import { DataTable, type DataTableColumn, type DataTablePart, type DataTableQuery } from "../../dist/data-table.js";

declare global {
  interface Window {
    /** Where each part that was asked for began. */
    __offsets: number[];
  }
}

interface Stay {
  id: string;
  guest: string;
  room: string;
  total: number;
}
interface StageProps {
  count?: number;
  pageSize?: number;
  /** Fetches them, 50 ms at a time. */
  isRemote?: boolean;
  /** How many times in a row the server is down. */
  failures?: number;
  selectable?: boolean;
  dir?: "ltr" | "rtl";
  /** In a centred column that is only as wide as what's in it asks for, as on a new Next.js page. */
  isCentred?: boolean;
  /** With a button in every row. */
  isRemovable?: boolean;
}

const columns: DataTableColumn<Stay>[] = [
  { id: "guest", header: "Guest", filter: "text" },
  { id: "room", header: "Room", filter: "choice", options: [{ value: "Loft" }, { value: "Byre" }] },
  { id: "total", header: "Total", align: "end", filter: "number" },
];
const remove: DataTableColumn<Stay> = {
  id: "delete",
  header: "Delete",
  headerHidden: true,
  cell: () => (
    <button type="button" style={{ height: 44 }}>
      Delete
    </button>
  ),
};
const keyOf = (row: Stay): string => row.id;

export function Stage({
  count = 100_000,
  pageSize,
  isRemote = false,
  failures = 0,
  selectable,
  dir,
  isCentred,
  isRemovable,
}: StageProps) {
  const rows = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: `s${i}`,
        guest: `Guest ${i + 1}`,
        room: i % 2 ? "Byre" : "Loft",
        total: (i * 37) % 1000,
      })),
    [count],
  );
  const left = useRef(failures);
  const [pressed, setPressed] = useState("");
  const load = async ({ offset, limit }: DataTableQuery): Promise<DataTablePart<Stay>> => {
    window.__offsets = [...(window.__offsets ?? []), offset];
    await new Promise((done) => setTimeout(done, 50));
    if (left.current-- > 0) throw new Error("down");
    return { rows: rows.slice(offset, offset + limit), total: rows.length };
  };
  return (
    <div dir={dir} style={isCentred ? { display: "flex", flexDirection: "column" } : undefined}>
      <div style={isCentred ? { maxWidth: 640, marginInline: "auto" } : undefined}>
        <DataTable
          caption="Stays"
          columns={isRemovable ? [...columns, remove] : columns}
          keyOf={keyOf}
          {...(isRemote ? { load } : { rows })}
          search
          pageSize={pageSize}
          selectable={selectable}
          actions={selectable ? (keys) => <button style={{ height: 44 }}>Export {keys.length}</button> : undefined}
          onRowPress={(row) => setPressed(row.guest)}
        />
      </div>
      <output data-pressed="">{pressed}</output>
    </div>
  );
}
