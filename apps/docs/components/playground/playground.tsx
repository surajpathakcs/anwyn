"use client";

import { Fragment, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { MorphButton } from "anwyn/button";
import "anwyn/button.css";
import { toCode, type CodeSpec } from "./code";
import { defaultsOf, type Control, type Controls, type Palette, type Values } from "./controls";
import { ColourField, Field, PaletteField } from "./field";
import { useCopy } from "./use-copy";

export interface PlaygroundSpec<C extends Controls> extends CodeSpec<C> {
  /** Draws the piece. Put `style` on it: it carries the chosen colours. */
  render: (values: Values<C>, style: CSSProperties) => ReactNode;
  /** Offer a button that mounts the piece afresh, for one that plays as it arrives. */
  replay?: boolean;
  palettes?: readonly Palette[];
}

const quiet =
  "min-h-11 rounded-full px-4 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 disabled:opacity-40 disabled:hover:text-muted";
const COPY_LABEL = { idle: "", copied: "Copied", failed: "Couldn't copy" } as const;

/** A live piece, controls for its props and colours, and the code for what's on screen. */
export function Playground<C extends Controls>({
  spec,
  frame = (piece) => <div className="mb-8 py-2">{piece}</div>,
}: {
  spec: PlaygroundSpec<C>;
  /** Draws what's round the piece. */
  frame?: (piece: ReactNode) => ReactNode;
}): ReactElement {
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
      {frame(<Fragment key={restartKey}>{spec.render(values, colours as CSSProperties)}</Fragment>)}

      <div className="overflow-hidden rounded-3xl border border-rule">
        <div className="grid grid-cols-1 gap-x-12 gap-y-1 px-5 pt-5 sm:grid-cols-2 sm:px-7">
          {controls.map(([name, control]) => (
            <Field
              key={name}
              name={name}
              control={control}
              value={values[name]}
              onChange={(value) => setValues((v) => ({ ...v, [name]: value }))}
            />
          ))}
          {spec.palettes ? <PaletteField palettes={spec.palettes} colours={colours} onChange={setColours} /> : null}
          {Object.entries(spec.colours ?? {}).map(([name, colour]) => (
            <ColourField
              key={name}
              colour={colour}
              value={colours[name]}
              onChange={(value) => setColours((c) => ({ ...c, [name]: value }))}
            />
          ))}
        </div>
        <div className="flex justify-end px-3 pb-2">
          {spec.replay ? (
            <button type="button" className={quiet} onClick={() => setRun((n) => n + 1)}>
              Replay
            </button>
          ) : null}
          <button type="button" className={quiet} disabled={!changed} onClick={reset}>
            Reset
          </button>
        </div>
        <div className="relative bg-code">
          <pre className="overflow-x-auto py-5 pl-5 pr-20 font-mono text-[13px] leading-6 sm:pl-7">
            <code>{code}</code>
          </pre>
          <div className="absolute right-3 top-3 flex items-center gap-3">
            <span role="status" className={status === "failed" ? "text-sm" : "sr-only"}>
              {COPY_LABEL[status]}
            </span>
            <MorphButton icon="copy" label="Copy code" pressed={status === "copied"} onClick={() => copy(code)} />
          </div>
        </div>
      </div>
    </section>
  );
}
