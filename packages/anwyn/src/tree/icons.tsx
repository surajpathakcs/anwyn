// The folder that opens and the sheet with its corner mark, on a 16 grid.
import type { ReactElement } from "react";
import type { Kind } from "./kinds";

const MARKS: Record<Kind, string> = {
  code: "M7 9.5 5.8 10.8 7 12.1M9 9.5l1.2 1.3L9 12.1",
  text: "M5.8 9.5h4.4M5.8 12h3",
  image: "m5.5 12.2 1.9-2.4 1.3 1.6.7-.8 1.1 1.6",
  data: "M5.8 9.3h4.4v3H5.8zM8 9.3v3",
  file: "",
};

export function FolderIcon(): ReactElement {
  return (
    <svg className="anwyn-tree-folder" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M2 12.5v-9h4l1.5 1.8h5.5v1.7" />
      <path className="anwyn-tree-front" d="M2 7h12v6H2z" />
    </svg>
  );
}

export function SheetIcon({ kind }: { kind: Kind }): ReactElement {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3.5 1.8h5.7l3.3 3.3v9.1h-9zM9 2v3.3h3.3" />
      {MARKS[kind] ? <path d={MARKS[kind]} /> : null}
    </svg>
  );
}
