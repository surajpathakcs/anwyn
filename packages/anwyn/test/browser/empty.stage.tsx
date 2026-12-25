import { useState, type ReactNode } from "react";
import { Empty } from "../../dist/empty.js";

/** The five drawings, and a search that finds nothing. */
export function Stage(): ReactNode {
  const [word, setWord] = useState("");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center" }}>
      {(["list", "photos", "messages", "search", "chart"] as const).map((picture) => (
        <Empty
          key={picture}
          picture={picture}
          style={{ width: 280 }}
          title={word && picture === "search" ? `Nothing for “${word}”` : `No ${picture} yet`}
          text="They'll show here once a guest has stayed."
          action={
            picture === "search" ? (
              <button type="button" onClick={() => setWord("loft")}>
                Look for a loft
              </button>
            ) : undefined
          }
        />
      ))}
    </div>
  );
}
