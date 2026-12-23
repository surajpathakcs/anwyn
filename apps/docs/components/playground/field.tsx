import { useId, type CSSProperties, type ReactElement, type ReactNode } from "react";
import type { Choice, Colour, Control, Palette } from "./controls";
import "./playground.css";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2";
const box = `rounded-full bg-foreground/[0.06] px-3.5 py-1.5 text-sm ${ring}`;

/** `id` names the control the label is for; a group of several is named by the label's own id instead. */
function Row({
  id,
  labelId,
  label,
  value,
  children,
}: {
  id?: string;
  labelId?: string;
  label: string;
  value?: string;
  children: ReactNode;
}): ReactElement {
  const Label = id === undefined ? "span" : "label";
  return (
    <div className="flex min-h-11 items-center gap-4">
      <Label id={labelId} htmlFor={id} className="w-20 shrink-0 text-sm text-muted">
        {label}
      </Label>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
        {children}
        {value === undefined ? null : (
          <span className="w-16 shrink-0 whitespace-nowrap text-right text-sm tabular-nums text-muted">{value}</span>
        )}
      </div>
    </div>
  );
}

/** Longer than this altogether and a row of options no longer fits beside its label (characters). */
const ROOM = 26;

function ChoiceField({
  label,
  control,
  value,
  onChange,
}: {
  label: string;
  control: Choice;
  value: string;
  onChange: (value: string) => void;
}): ReactElement {
  const id = useId();
  if (control.options.join("").length > ROOM) {
    return (
      <Row id={id} label={label}>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={box}>
          {control.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </Row>
    );
  }
  return (
    <Row labelId={id} label={label}>
      <div role="radiogroup" aria-labelledby={id} className="flex rounded-full bg-foreground/[0.06] p-0.5">
        {control.options.map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name={id}
              value={option}
              checked={option === value}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {option}
          </label>
        ))}
      </div>
    </Row>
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
            style={
              { "--at": `${((Number(value) - control.min) / (control.max - control.min)) * 100}%` } as CSSProperties
            }
            className={`playground-range min-w-0 flex-1 rounded-full ${ring}`}
          />
        </Row>
      );
    case "choice":
      return <ChoiceField label={label} control={control} value={String(value)} onChange={onChange} />;
    case "toggle":
      return (
        <Row id={id} label={label}>
          <input
            id={id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className={`playground-switch ${ring}`}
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
            className={`min-w-0 flex-1 ${box}`}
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
    <Row id={id} label={colour.label} value={value}>
      <input
        id={id}
        type="color"
        value={value ?? colour.default}
        onChange={(e) => onChange(e.target.value)}
        className={`playground-well ${ring}`}
      />
    </Row>
  );
}

/** Sets several colours at once. The first swatch goes back to the piece's own. */
export function PaletteField({
  palettes,
  colours,
  onChange,
}: {
  palettes: readonly Palette[];
  colours: Readonly<Record<string, string>>;
  onChange: (colours: Readonly<Record<string, string>>) => void;
}): ReactElement {
  const id = useId();
  const same = (palette: Palette): boolean =>
    Object.entries(palette.colours).every(([name, colour]) => colours[name] === colour);
  const plain = Object.keys(colours).length === 0;
  return (
    <Row labelId={id} label="Palette">
      <div role="group" aria-labelledby={id} className="flex gap-1">
        {[{ name: "Its own", colours: {} }, ...palettes].map((palette, i) => {
          const [face = "var(--foreground)", ink = "var(--background)"] = Object.values(palette.colours);
          return (
            <button
              key={palette.name}
              type="button"
              aria-label={palette.name}
              title={palette.name}
              aria-pressed={i === 0 ? plain : same(palette)}
              onClick={() => onChange(palette.colours)}
              className={`grid size-9 place-items-center rounded-full border-2 border-transparent aria-pressed:border-foreground ${ring}`}
            >
              <span
                className="size-6 rounded-full shadow-[inset_0_0_0_1px_rgb(128_128_128/0.35)]"
                style={{ background: `linear-gradient(135deg, ${face} 62%, ${ink} 62%)` }}
              />
            </button>
          );
        })}
      </div>
    </Row>
  );
}
