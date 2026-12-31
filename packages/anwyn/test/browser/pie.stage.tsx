import { useState, type ReactElement } from "react";
import { Pie, type PieProps } from "../../dist/pie.js";

const before = [
  { id: "uk", name: "United Kingdom and the islands around it", value: 214 },
  { id: "de", name: "Germany", value: 96 },
  { id: "fr", name: "France", value: 71 },
];

export function Stage(props: Partial<PieProps>): ReactElement {
  const [data, setData] = useState(before);
  return (
    <div>
      <button
        type="button"
        onClick={() => setData((list) => list.map((d) => (d.id === "fr" ? { ...d, value: 310 } : d)))}
      >
        More from France
      </button>
      <Pie label="Guests" data={data} {...props} />
    </div>
  );
}
