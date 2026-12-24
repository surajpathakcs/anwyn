import { useState, type CSSProperties, type ReactNode } from "react";
import { Dialog } from "../../dist/dialog.js";
import { Popover } from "../../dist/popover.js";
import { Select } from "../../dist/select.js";

interface StageProps {
  openOn?: "press" | "hover";
  side?: "top" | "bottom" | "left" | "right";
  /** Pushes the button down the page, in px. */
  down?: number;
  /** As many lines in the panel. */
  lines?: number;
  dir?: "ltr" | "rtl";
  arrow?: boolean;
}

const clipped: CSSProperties = { overflow: "hidden", height: 90, padding: 20, transform: "translateX(0)" };

/** A button with a panel that holds a field, a select, a dialog and another panel, in a box that clips. */
export function Stage({ openOn, side, down = 0, lines = 0, dir, arrow }: StageProps): ReactNode {
  const [pressed, setPressed] = useState(0);
  const [heard, setHeard] = useState<string[]>([]);
  const [asks, setAsks] = useState(false);
  return (
    <div dir={dir} style={{ padding: 40, paddingTop: 40 + down }}>
      <button type="button">Before</button>
      <div style={clipped}>
        <Popover
          label="Rates"
          openOn={openOn}
          side={side}
          arrow={arrow}
          onOpenChange={(open) => setHeard((all) => [...all, open ? "open" : "closed"])}
          content={(close) => (
            <>
              <input aria-label="Note" />
              <Select
                label="Season"
                defaultValue="winter"
                options={[
                  { value: "winter", label: "Winter" },
                  { value: "summer", label: "Summer" },
                ]}
              />
              <Popover label="Why" content={<button type="button">Fine</button>}>
                <button type="button">Why?</button>
              </Popover>
              <button type="button" onClick={() => setAsks(true)}>
                Ask
              </button>
              <Dialog open={asks} onClose={() => setAsks(false)} title="Really?">
                Yes.
              </Dialog>
              {Array.from({ length: lines }, (_, i) => (
                <p key={i}>Line {i + 1}</p>
              ))}
              <button type="button" onClick={close}>
                Done
              </button>
            </>
          )}
        >
          <button type="button">Rates</button>
        </Popover>
      </div>
      <button type="button" onClick={() => setPressed((n) => n + 1)}>
        After
      </button>
      <output data-pressed="">{pressed}</output>
      <output data-heard="">{heard.join()}</output>
      <div style={{ height: 1500 }} />
    </div>
  );
}
