"use client";

import { useState, type ReactElement } from "react";
import { Code } from "anwyn/code";
import { Tabs } from "anwyn/tabs";
import "anwyn/code.css";
import "anwyn/tabs.css";
import { change, install, long, steps } from "./steps";

export function StepsDemo(): ReactElement {
  const [at, setAt] = useState<string>(steps[0].id);
  const step = steps.find(({ id }) => id === at) ?? steps[0];
  return (
    <div className="mt-10">
      <Tabs label="Step" value={at} onValueChange={setAt} tabs={steps.map(({ id, label }) => ({ id, label }))} />
      {/* Tall enough for the last step, so the page below stays still. */}
      <div className="mt-5 min-h-[31rem]">
        <Code name="send.jsx" code={step.code} />
      </div>
    </div>
  );
}

export const InstallDemo = (): ReactElement => <Code className="mt-6" files={install} />;

export const DiffDemo = (): ReactElement => <Code className="mt-6" lang="diff" code={change} />;

export const FocusDemo = (): ReactElement => (
  <Code className="mt-6" name="send.jsx" code={steps[1].code} focus="4, 6-10" numbers />
);

export const FoldDemo = (): ReactElement => <Code className="mt-6" name="send.jsx" code={long} lines={8} />;
