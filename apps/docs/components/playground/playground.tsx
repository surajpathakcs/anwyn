"use client";

import { Fragment, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { toCode, type CodeSpec } from "./code";
import { defaultsOf, type Control, type Controls, type Values } from "./controls";
import { ColourField, Field } from "./field";
import { useCopy } from "./use-copy";

export interface PlaygroundSpec<C extends Controls> extends CodeSpec<C> {
  /** Draws the piece. Put `style` on it: it carries the chosen colours. */
  render: (values: Values<C>, style: CSSProperties) => ReactNode;
  /** Offer a button that mounts the piece afresh, for one that plays as it arrives. */
  replay?: boolean;
}

const button =
  "rounded-md border border-rule px-3 py-1.5 text-sm transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2";
const COPY_LABEL = { idle: "Copy code", copied: "Copied", failed: "Couldn't copy" } as const;

/** A live piece, controls for its props and colours, and the code for what's on screen. */
export function Playground<C extends Controls>({ spec }: { spec: PlaygroundSpec<C> }): ReactElement {
  const [values, setValues] = useState(() => defaultsOf(spec.controls));
  const [colours, setColours] = useState<Readonly<Record<string, string>>>({});
  const [run, setRun] = useState(0);
  const { status, copy } = useCopy();

  const controls: [string, Control][] = Object.entries(spec.controls);
  const code = toCode(spec, values, colours);
  const restartKey = JSON.stringify([run, ...controls.filter(([, c]) => c.restart).map(([name]) => values[name])]);
  const changed = Object.keys(colours).length > 0 || controls.some(([name, c]) => values[name] !== c.default);

  const reset = (): void => {
    setValues(defaultsOf(spec.controls));
    setColours({});
  };

  return (
    <section aria-label={`${spec.component} playground`} className="mt-10">
      <div className="py-2">
        <Fragment key={restartKey}>{spec.render(values, colours as CSSProperties)}</Fragment>
      </div>

      <div className="mt-8 rounded-xl border border-rule">
        <div className="grid grid-cols-1 gap-x-10 gap-y-2 p-5 sm:grid-cols-2">
          {controls.map(([name, control]) => (
            <Field
              key={name}
              name={name}
              control={control}
              value={values[name]}
              onChange={(value) => setValues((v) => ({ ...v, [name]: value }))}
            />
          ))}
          {Object.entries(spec.colours ?? {}).map(([name, colour]) => (
            <ColourField
              key={name}
              colour={colour}
              value={colours[name]}
              onChange={(value) => setColours((c) => ({ ...c, [name]: value }))}
            />
          ))}
        </div>
        <pre className="overflow-x-auto border-t border-rule bg-code px-5 py-4 font-mono text-[13px] leading-6">
          <code>{code}</code>
        </pre>
        <div className="flex flex-wrap items-center gap-2 border-t border-rule px-5 py-3">
          <button type="button" className={button} onClick={() => copy(code)}>
            {COPY_LABEL[status]}
          </button>
          {spec.replay ? (
            <button type="button" className={button} onClick={() => setRun((n) => n + 1)}>
              Replay
            </button>
          ) : null}
          <button type="button" className={`${button} disabled:opacity-40`} disabled={!changed} onClick={reset}>
            Reset
          </button>
          <span role="status" className="sr-only">
            {status === "idle" ? "" : COPY_LABEL[status]}
          </span>
        </div>
      </div>
    </section>
  );
}
