import { useState, type ReactNode } from "react";
import { Progress, Steps } from "../../dist/progress.js";

const steps = ["Dates", "Room", "You", "Pay"].map((label) => ({ id: label, label }));

/** A bar pushed along by buttons, and four steps. */
export function Stage(): ReactNode {
  const [value, setValue] = useState<number>();
  const [status, setStatus] = useState<"busy" | "done">("busy");
  const [current, setCurrent] = useState(0);
  return (
    <div>
      <Progress label="Sending" value={value} status={status} />
      <button type="button" onClick={() => setValue(40)}>
        Forty
      </button>
      <button type="button" onClick={() => setStatus("done")}>
        Finish
      </button>
      <Steps steps={steps} current={current} onStepSelect={setCurrent} />
      <button type="button" onClick={() => setCurrent(current + 1)}>
        Next
      </button>
    </div>
  );
}
