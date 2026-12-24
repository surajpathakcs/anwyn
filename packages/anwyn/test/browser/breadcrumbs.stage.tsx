import type { ReactNode } from "react";
import { Breadcrumbs } from "../../dist/breadcrumbs.js";

const trail = ["Ashgrove", "Guests", "Winter stays", "January 2027", "Morag Sinclair"];

export function Stage({ rtl = false, row = false, last }: { rtl?: boolean; row?: boolean; last?: string }): ReactNode {
  const words = last === undefined ? trail : [...trail.slice(0, -1), last];
  const crumbs = (
    <Breadcrumbs items={words.map((label) => ({ label, href: `#${label.split(" ")[0].toLowerCase()}` }))} />
  );
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ display: row ? "flex" : "block", justifyContent: "space-between" }}>
      {crumbs}
      {row ? <button style={{ flex: "none", width: 120 }}>Print</button> : null}
    </div>
  );
}
