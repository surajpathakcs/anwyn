import { useState, type ReactNode } from "react";
import { Alert, Banner } from "../../dist/alert.js";

/** In a column with gaps, above something that mustn't jump; and a banner that remembers. */
export function Stage(): ReactNode {
  const [open, setOpen] = useState(false);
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
