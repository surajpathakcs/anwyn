import type { ReactNode } from "react";
import type { Allowed } from "./allow";
import type { Order } from "./keys";
import type { EditorLabels } from "./types";

export interface Tool {
  name: Exclude<keyof EditorLabels, "tools">;
  does: Exclude<Order, null>;
  /** For aria-keyshortcuts, with Control. */
  keys?: string;
  icon: ReactNode;
}

const TEXT = { fontSize: 11, fontWeight: 600, fill: "currentColor", stroke: "none", textAnchor: "middle" } as const;

const GROUPS: readonly (readonly Tool[])[] = [
  [
    {
      name: "heading",
      does: { kind: "h2" },
      icon: (
        <>
          <path d="M4 5v10M10.5 5v10M4 10h6.5" />
          <path d="M13.5 11.500c0-2 3.3-2 3.3 0 0 1.3-3.3 2-3.3 3.500h3.5" />
        </>
      ),
    },
    {
      name: "subheading",
      does: { kind: "h3" },
      icon: (
        <>
          <path d="M4 5v10M10.5 5v10M4 10h6.5" />
          <path d="M13.5 10.200h3.200l-1.7 1.900c2.6-.2 2.6 2.9.2 2.9-.8 0-1.4-.3-1.8-.8" />
        </>
      ),
    },
  ],
  [
    {
      name: "bold",
      does: { mark: "bold" },
      keys: "B",
      icon: (
        <path strokeWidth={2} d="M6.5 4.500h4a2.6 2.6 0 0 1 0 5.200h-4zM6.5 9.700h4.700a2.9 2.9 0 0 1 0 5.800H6.500z" />
      ),
    },
    {
      name: "italic",
      does: { mark: "italic" },
      keys: "I",
      icon: <path d="M8.5 4.500h5M6.5 15.500h5M11.2 4.500l-2.4 11" />,
    },
    {
      name: "underline",
      does: { mark: "underline" },
      keys: "U",
      icon: <path d="M6 4.500V9a4 4 0 0 0 8 0V4.500M5.5 16.500h9" />,
    },
    {
      name: "strike",
      does: { mark: "strike" },
      keys: "Shift+X",
      icon: (
        <path d="M13.5 6.500c-.6-1.3-1.8-2-3.5-2-3.6 0-4.3 3.3-2 4.700M4 10h12M6.5 13.500c.6 1.3 1.8 2 3.5 2 3 0 4.2-2.2 3.4-4" />
      ),
    },
    { name: "code", does: { mark: "code" }, icon: <path d="M7 6l-4 4 4 4M13 6l4 4-4 4" /> },
    {
      name: "link",
      does: "link",
      keys: "K",
      icon: (
        <path d="M8.5 11.500a3 3 0 0 0 4.3 0l2.7-2.700a3 3 0 0 0-4.3-4.300l-.9.900M11.5 8.500a3 3 0 0 0-4.3 0l-2.7 2.700a3 3 0 0 0 4.3 4.300l.9-.9" />
      ),
    },
  ],
  [
    {
      name: "bullets",
      does: { kind: "ul" },
      keys: "Shift+8",
      icon: (
        <>
          <path d="M8 5.500h8.500M8 10h8.500M8 14.500h8.5" />
          <path strokeWidth={2.4} d="M4 5.500h.01M4 10h.01M4 14.500h.01" />
        </>
      ),
    },
    {
      name: "numbers",
      does: { kind: "ol" },
      keys: "Shift+7",
      icon: (
        <>
          <path d="M9 5.500h7.500M9 14.500h7.5" />
          <text x={4.5} y={9} {...TEXT}>
            1
          </text>
          <text x={4.5} y={18} {...TEXT}>
            2
          </text>
        </>
      ),
    },
    { name: "quote", does: { kind: "quote" }, icon: <path d="M4 5v10M8 6.500h8.500M8 10h8.500M8 13.500h5" /> },
    { name: "codeblock", does: { kind: "code" }, icon: <path d="M3.5 4.500h13v11h-13zM8 8l-2 2 2 2M12 8l2 2-2 2" /> },
  ],
  [
    {
      name: "undo",
      does: { step: "back" },
      keys: "Z",
      icon: <path d="M7 4.500L3.5 8 7 11.500M4 8h7.500a4 4 0 0 1 0 8H8" />,
    },
    {
      name: "redo",
      does: { step: "on" },
      keys: "Shift+Z",
      icon: <path d="M13 4.500L16.5 8 13 11.500M16 8H8.500a4 4 0 0 0 0 8H12" />,
    },
  ],
];

/** The tools for what's allowed, in their groups. */
export const toolsFor = ({ mark, kind, link }: Allowed): Tool[][] =>
  GROUPS.map((group) =>
    group.filter(({ does }) =>
      does === "link" ? link : "mark" in does ? mark(does.mark) : "kind" in does ? kind(does.kind) : true,
    ),
  ).filter((group) => group.length > 0);
