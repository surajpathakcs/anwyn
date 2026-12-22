import type { Colour, Controls, Values } from "./controls";

/** Anything that can be written as a JSX attribute. */
export type Attribute = string | number | boolean | readonly unknown[] | Readonly<Record<string, unknown>>;
/** Attributes by name. One that is undefined is left out. */
export type Attributes = Readonly<Record<string, Attribute | undefined>>;

export interface CodeSpec<C extends Controls> {
  /** The component's name, such as "Dust". */
  component: string;
  /** Its import path after "anwyn/", such as "dust". */
  entry: string;
  /** Other components from the same entry that `children` uses. */
  also?: readonly string[];
  /** Whether it has a stylesheet to import. Default true. */
  stylesheet?: boolean;
  controls: C;
  colours?: Readonly<Record<`--anwyn-${string}`, Colour>>;
  /** Attributes the code always shows: required props, and props built from controls that aren't props themselves. */
  fixed?: (values: Values<C>) => Attributes;
  /** What goes between the tags, as source. Left out, the tag closes itself. */
  children?: string;
}

const WIDTH = 80;

const indent = (source: string): string => source.replace(/^(?=.)/gm, "  ");

/** A value as a person would write it: bare keys, and long objects and lists of objects broken over lines. */
function literal(value: unknown): string {
  if (Array.isArray(value)) {
    const items = value.map(literal);
    return items.some((item) => item.startsWith("{"))
      ? `[\n${items.map((item) => `${indent(item)},\n`).join("")}]`
      : `[${items.join(", ")}]`;
  }
  if (typeof value === "object" && value !== null) {
    const pairs = Object.entries(value).map(
      ([key, item]) => `${/^[\w$]+$/.test(key) ? key : JSON.stringify(key)}: ${literal(item)}`,
    );
    const line = `{ ${pairs.join(", ")} }`;
    return line.length <= WIDTH ? line : `{\n${pairs.map((pair) => `${indent(pair)},\n`).join("")}}`;
  }
  return JSON.stringify(value);
}

function attribute(name: string, value: Attribute): string {
  if (value === true) return name;
  if (typeof value === "string" && !/["\\\n]/.test(value)) return `${name}="${value}"`;
  return `${name}={${literal(value)}}`;
}

/** The code for a piece as it's set up now. Props still at their default are left out. */
export function toCode<C extends Controls>(
  spec: CodeSpec<C>,
  values: Values<C>,
  colours: Readonly<Record<string, string>>,
): string {
  const attributes = Object.entries(spec.fixed?.(values) ?? {}).flatMap(([name, value]) =>
    value === undefined ? [] : [attribute(name, value)],
  );
  for (const [name, control] of Object.entries(spec.controls)) {
    const value = values[name];
    if (control.prop !== false && value !== control.default) attributes.push(attribute(name, value));
  }
  if (Object.keys(colours).length > 0) attributes.push(`style={${literal(colours)} as React.CSSProperties}`);

  const { component, entry, children } = spec;
  const end = children ? ">" : " />";
  const line = [`<${component}`, ...attributes].join(" ") + end;
  const open =
    line.length <= WIDTH && !line.includes("\n")
      ? line
      : [`<${component}`, ...attributes.map(indent), end.trim()].join("\n");

  return [
    `import { ${[component, ...(spec.also ?? [])].join(", ")} } from "anwyn/${entry}";`,
    ...(spec.stylesheet === false ? [] : [`import "anwyn/${entry}.css";`]),
    "",
    open,
    ...(children ? [indent(children), `</${component}>`] : []),
  ].join("\n");
}
