/** What a control can be besides its value. */
interface ControlOptions {
  /** Shown beside the control. Default: the prop's name. */
  label?: string;
  /** Mount the piece afresh when this changes, for props that are only read at the start. */
  restart?: boolean;
  /** False when this isn't a prop of the piece, only something the spec's `fixed` builds props from. */
  prop?: boolean;
}

export interface Range extends ControlOptions {
  kind: "range";
  default: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface Choice<T extends string = string> extends ControlOptions {
  kind: "choice";
  default: T;
  options: readonly T[];
}

export interface Toggle extends ControlOptions {
  kind: "toggle";
  default: boolean;
}

export interface Text extends ControlOptions {
  kind: "text";
  default: string;
  maxLength: number;
}

/** A photograph: one of a few samples by its address, or the visitor's own by a blob: one. */
export interface Picture extends ControlOptions {
  kind: "picture";
  default: string;
  options: readonly { src: string; alt: string }[];
}

export type Control = Range | Choice | Toggle | Text | Picture;
export type Controls = Readonly<Record<string, Control>>;

/** The current value of every control, typed from the controls themselves. */
export type Values<C extends Controls> = { [K in keyof C]: C[K]["default"] };

/** A colour the visitor can change, set through one of the piece's CSS variables. */
export interface Colour {
  label: string;
  /** The stylesheet's own value in the light scheme, as #rrggbb. */
  default: string;
}

/** Colours that look well together, chosen with one press. */
export interface Palette {
  name: string;
  colours: Readonly<Record<`--anwyn-${string}`, string>>;
}

export const range = (
  value: number,
  min: number,
  max: number,
  step: number,
  options: ControlOptions & { unit?: string } = {},
): Range => ({
  kind: "range",
  default: value,
  min,
  max,
  step,
  ...options,
});

export const choice = <const T extends string>(
  options: readonly [T, ...T[]],
  { initial = options[0], ...rest }: ControlOptions & { initial?: NoInfer<T> } = {},
): Choice<T> => ({
  kind: "choice",
  default: initial,
  options,
  ...rest,
});

export const toggle = (value: boolean, options: ControlOptions = {}): Toggle => ({
  kind: "toggle",
  default: value,
  ...options,
});

export const text = (value: string, maxLength: number, options: ControlOptions = {}): Text => ({
  kind: "text",
  default: value,
  maxLength,
  ...options,
});

export const picture = (
  options: readonly [Picture["options"][number], ...Picture["options"][number][]],
  rest: ControlOptions = {},
): Picture => ({
  kind: "picture",
  default: options[0].src,
  options,
  ...rest,
});

export function defaultsOf<C extends Controls>(controls: C): Values<C> {
  return Object.fromEntries(Object.entries(controls).map(([name, control]) => [name, control.default])) as Values<C>;
}
