import type { ReactElement, ReactNode } from "react";
import { C } from "./text";

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-muted">
          <tr className="border-b border-rule">
            {head.map((h) => (
              <th key={h} className="py-2 pr-6 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-rule align-top">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-6 leading-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Props table: Prop, Type, Default, What it does. One without a default is required, unless it's `optional`. */
export function PropsTable({
  rows,
}: {
  rows: { name: string; type: string; default?: string; optional?: true; children: ReactNode }[];
}): ReactElement {
  return (
    <Table
      head={["Prop", "Type", "Default", "What it does"]}
      rows={rows.map((r) => [
        <C key="n">{r.name}</C>,
        <C key="t">{r.type}</C>,
        r.default ? (
          <C key="d">{r.default}</C>
        ) : (
          <span key="d" className="text-muted">
            {r.optional ? "optional" : "required"}
          </span>
        ),
        r.children,
      ])}
    />
  );
}

const isColour = (v: string): boolean => /^(#|rgb|oklch)/.test(v);

function Value({ v }: { v: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      {isColour(v) ? (
        <span
          aria-hidden="true"
          style={{
            width: 10,
            height: 10,
            borderRadius: 2,
            background: v,
            boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .12)",
            flex: "none",
          }}
        />
      ) : null}
      <C>{v}</C>
    </span>
  );
}

/** CSS variables table: Variable, Light, Dark, What it sets. Colour values get a 10px swatch before them. */
export function VarsTable({
  rows,
}: {
  rows: { name: string; light: string; dark?: string; children: ReactNode }[];
}): ReactElement {
  return (
    <Table
      head={["Variable", "Light", "Dark", "What it sets"]}
      rows={rows.map((r) => [
        <C key="n">{r.name}</C>,
        <Value key="l" v={r.light} />,
        r.dark ? (
          <Value key="d" v={r.dark} />
        ) : (
          <span key="d" className="text-muted">
            same
          </span>
        ),
        r.children,
      ])}
    />
  );
}
