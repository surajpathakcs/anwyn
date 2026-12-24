import { useState, type ReactNode } from "react";
import { Alert, Banner } from "../../dist/alert.js";

const names = ["a", "b", "c", "d"];

/** Four at once, in a grid with gaps or in a page's ordinary flow with margins of their own. */
function Four({ box }: { box: "grid" | "flow" }): ReactNode {
  const [there, setThere] = useState(names);
  return (
    <>
      <button type="button" onClick={() => setThere(there.length ? [] : names)}>
        Toggle
      </button>
      <div style={box === "grid" ? { display: "grid", gap: 24 } : undefined}>
        {names.map((name) => (
          <Alert
            key={name}
            title={name}
            style={box === "flow" ? { marginBlock: 24 } : undefined}
            open={there.includes(name)}
            onOpenChange={() => setThere((now) => now.filter((other) => other !== name))}
          />
        ))}
      </div>
      <p style={{ marginBlock: 16 }}>
        <a href="#below">Below</a>
      </p>
    </>
  );
}

/** In a column with gaps, above something that mustn't jump; and a banner that remembers. */
export function Stage({ four }: { four?: "grid" | "flow" }): ReactNode {
  const [open, setOpen] = useState(false);
  if (four) return <Four box={four} />;
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Banner sticky title="Gale on Thursday." remember="anwyn-test-gale">
        The afternoon boats won&apos;t sail.
      </Banner>
      <button type="button" onClick={() => setOpen(!open)}>
        Toggle
      </button>
      <Alert tone="bad" title="The card was refused" open={open} onOpenChange={setOpen}>
        Nothing was taken. Try another, or ring us.
      </Alert>
      <a href="#below">Below</a>
    </div>
  );
}
