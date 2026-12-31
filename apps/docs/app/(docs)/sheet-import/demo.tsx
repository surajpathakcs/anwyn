"use client";

import { useState } from "react";
import { SheetImport, type SheetColumn, type SheetRow, type SheetTools } from "anwyn/sheet-import";
import "anwyn/sheet-import.css";

const columns: SheetColumn[] = [
  { id: "name", name: "Name", required: true, also: ["Guest"] },
  { id: "email", name: "Email", kind: "email", required: true, unique: true },
  { id: "arrives", name: "Arrives", kind: "date", required: true, also: ["Check in"] },
  {
    id: "nights",
    name: "Nights",
    kind: "number",
    check: (nights) => (Number(nights) > 21 ? "Three weeks at most" : undefined),
  },
  { id: "room", name: "Room", kind: "choice", options: ["The Loft", "Shore Room", "Garden Room"] },
];

/** As such files come: a title on top, days in three styles, a name missing and an address twice. */
const messy = `Ashgrove bookings 2026,,,,,
,,,,,
Guest name,E-mail,Check in,No. of nights,Room,Notes
Priya Nair,priya@example.com,03/07/2026,3,the loft,
Jonas Brekke,jonas@example,5 July 2026,2,Shore Room,late ferry
,ines@example.com,2026-07-09,1,Garden Room,
"Teller, Morag",morag@example.com,31/06/2026,4,Shore Room,
Declan Moss,declan@example.com,12/07/2026,two,Garden Room,
Rhona Kettle,rhona@example.com,14/07/2026,5,Shore Room,dog
Yuki Tanabe,priya@example.com,18/07/2026,3,Attic,
Oskar Lind,oskar@example.com,20/07/2026,40,The Loft,
Bea Corrin,bea@example.com,22/07/2026,2,garden-room,
`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Stands in for a server that already knows one of the guests. */
async function save(rows: SheetRow[], { progress }: SheetTools) {
  for (let done = 1; done <= 4; done++) {
    await wait(350);
    progress(done / 4);
  }
  const known = rows.findIndex((row) => row.email === "rhona@example.com");
  return known < 0 ? undefined : { [known]: { email: "Already a guest here" } };
}

export function SheetImportDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className="mt-12 mb-8" key={round}>
      <SheetImport
        label="Import guests"
        columns={columns}
        onImport={save}
        locale="en-GB"
        className="[--anwyn-sheet-import-paper:var(--background)]"
      />
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem] text-muted">
        <a
          className="underline decoration-rule underline-offset-4 hover:text-foreground"
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(messy)}`}
          download="ashgrove-bookings.csv"
        >
          Get a messy file to try
        </a>
        <button
          type="button"
          className="cursor-pointer underline decoration-rule underline-offset-4 hover:text-foreground"
          onClick={() => {
            // The same as dropping that file on it.
            setRound((n) => n + 1);
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const place = document.querySelector(".anwyn-sheet-import-pick");
                const carried = new DataTransfer();
                carried.items.add(new File([messy], "ashgrove-bookings.csv", { type: "text/csv" }));
                place?.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: carried }));
              }),
            );
          }}
        >
          Or drop it in for me
        </button>
      </p>
    </div>
  );
}
