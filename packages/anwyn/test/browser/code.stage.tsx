import { useState, type ReactElement } from "react";
import { Code } from "../../dist/code.js";

const steps = [
  "export function Send() {\n  return (\n    <button>Send</button>\n  );\n}",
  'export function Send({ busy }) {\n  // Says so while it works.\n  const label = busy ? "Sending" : "Send";\n\n  return (\n    <button>{label}</button>\n  );\n}',
];

/** A file in two steps. */
export function Stage(): ReactElement {
  const [step, setStep] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setStep(1 - step)}>
        Step
      </button>
      <Code name="send.jsx" code={steps[step]} />
      <Code
        files={[
          { name: "far.ts", code: `const url = "${"far/".repeat(60)}";` },
          { name: "near.ts", code: "near();" },
        ]}
      />
    </>
  );
}
