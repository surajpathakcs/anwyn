import type { ReactNode } from "react";
import { Sidebar } from "../../dist/sidebar.js";

const Square = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M3 3h10v10H3z" />
  </svg>
);

/** A back office in a frame, with the sidebar contained in it. */
export function Stage({ rtl = false }: { rtl?: boolean }): ReactNode {
  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      style={{ containerType: "inline-size", position: "relative", display: "flex", height: 440, overflow: "hidden" }}
    >
      <Sidebar
        data-anwyn-contained=""
        brand="Ashgrove"
        brandSmall="A"
        end="Morag"
        groups={[
          {
            title: "Desk",
            items: [
              { id: "today", label: "Today", icon: <Square />, href: "#today", current: true },
              {
                id: "rooms",
                label: "Rooms",
                icon: <Square />,
                items: [{ id: "loft", label: "The Loft", href: "#loft" }],
              },
              { id: "guests", label: "Guests and everyone who has ever stayed with us", href: "#guests" },
            ],
          },
          { items: Array.from({ length: 20 }, (_, i) => ({ id: `n${i}`, label: `Note ${i}`, href: "#note" })) },
        ]}
      />
      <main style={{ flex: 1 }}>
        <input aria-label="Search" />
      </main>
    </div>
  );
}
