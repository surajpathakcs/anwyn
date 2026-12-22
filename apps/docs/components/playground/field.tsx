import { useId, type ReactElement, type ReactNode } from "react";
import type { Colour, Control } from "./controls";

const box = "rounded-md border border-rule bg-background px-2 py-1 text-sm";
const ring = "focus-visible:outline-2 focus-visible:outline-offset-2";

function Row({
  id,
  label,
  value,
  children,
}: {
  id: string;
  label: string;
  value?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <div className="flex min-h-9 items-center gap-4">
      <label htmlFor={id} className="w-28 shrink-0 text-sm text-muted">
        {label}
      </label>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
        {children}
        {value === undefined ? null : (
          <span className="w-14 shrink-0 text-right font-mono text-xs tabular-nums">{value}</span>
        )}
      </div>
    </div>
  );
}

interface FieldProps {
  name: string;
  control: Control;
  value: Control["default"];
  onChange: (value: Control["default"]) => void;
}

/** One labelled control, drawn with the browser's own inputs. */
export function Field({ name, control, value, onChange }: FieldProps): ReactElement {
  const id = useId();
  const label = control.label ?? name;
  switch (control.kind) {
    case "range":
      return (
        <Row id={id} label={label} value={`${value}${control.unit ?? ""}`}>
          <input
            id={id}
            type="range"
            min={control.min}
            max={control.max}
            step={control.step}
            value={Number(value)}
            onChange={(e) => onChange(e.target.valueAsNumber)}
            className={`min-w-0 flex-1 accent-foreground ${ring}`}
          />
        </Row>
      );
    case "choice":
      return (
        <Row id={id} label={label}>
          <select id={id} value={String(value)} onChange={(e) => onChange(e.target.value)} className={`${box} ${ring}`}>
            {control.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </Row>
      );
    case "toggle":
      return (
        <Row id={id} label={label}>
          <input
            id={id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className={`size-4 accent-foreground ${ring}`}
          />
        </Row>
      );
    case "text":
      return (
        <Row id={id} label={label}>
          <input
            id={id}
            type="text"
            value={String(value)}
            maxLength={control.maxLength}
            onChange={(e) => onChange(e.target.value)}
            className={`min-w-0 flex-1 ${box} ${ring}`}
          />
        </Row>
      );
  }
}

/** A colour well for one of the piece's CSS variables. */
export function ColourField({
  colour,
  value,
  onChange,
}: {
  colour: Colour;
  value: string | undefined;
  onChange: (value: string) => void;
}): ReactElement {
  const id = useId();
  return (
    <Row id={id} label={colour.label} value={value ?? "default"}>
      <input
        id={id}
        type="color"
        value={value ?? colour.default}
        onChange={(e) => onChange(e.target.value)}
        className={`h-7 w-10 cursor-pointer rounded-md border border-rule bg-background p-0.5 ${ring}`}
      />
    </Row>
  );
}
