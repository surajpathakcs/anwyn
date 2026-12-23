import type { ReactNode } from "react";
import { Accordion } from "../../dist/accordion.js";

const items = ["Dogs", "Late arrival", "Breakfast"].map((title) => ({
  id: title,
  title,
  content: <p style={{ height: 200, margin: 0 }}>{title === "Breakfast" ? "Porridge and kippers." : "Yes."}</p>,
}));

/** Three questions with tall answers, and room below to scroll. */
export function Stage(): ReactNode {
  return (
    <div style={{ paddingBlock: "300px 1200px" }}>
      <Accordion items={items} />
    </div>
  );
}
