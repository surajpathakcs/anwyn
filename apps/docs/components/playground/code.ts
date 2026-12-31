import { extras } from "@/content/styles";
import type { Colour, Controls, Values } from "./controls";

/** Source to print as it stands, for what isn't a plain value: a handler, a variable, an element. */
export class Source {
  constructor(readonly text: string) {}
}
export const source = (text: string): Source => new Source(text);

/** Anything that can be written as a JSX attribute. */
export type Attribute = Source | string | number | boolean | readonly unknown[] | Readonly<Record<string, unknown>>;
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
  children?: string | ((values: Values<C>) => string);
}

const WIDTH = 80;

/** A picture's address as the code shows it: the visitor's own has no address anyone else could use. */
export const pictureInCode = (src: string): string => (src.startsWith("blob:") ? "/your-photo.jpg" : src);

/** Words as they'd stand between two tags. */
export const words = (text: string): string => (/[{}<>&]|^\s|\s$|^$/.test(text) ? `{${JSON.stringify(text)}}` : text);

const indent = (source: string): string => source.replace(/^(?=.)/gm, "  ");

/** A value as a person would write it: bare keys, and long objects and lists of objects broken over lines. */
function literal(value: unknown): string {
  if (value instanceof Source) return value.text;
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

/** The pieces that aren't in the shared stylesheet, whose code shows their own. */
const own: ReadonlySet<string> = new Set(extras);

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
    if (control.prop === false || value === control.default) continue;
    attributes.push(attribute(name, control.kind === "picture" ? pictureInCode(String(value)) : value));
  }
  if (Object.keys(colours).length > 0) attributes.push(`style={${literal(colours)} as React.CSSProperties}`);

  const { component, entry } = spec;
  const children = typeof spec.children === "function" ? spec.children(values) : spec.children;
  const end = children ? ">" : " />";
  const line = [`<${component}`, ...attributes].join(" ") + end;
  const open =
    line.length <= WIDTH && !line.includes("\n")
      ? line
      : [`<${component}`, ...attributes.map(indent), end.trim()].join("\n");

  return [
    `import { ${[component, ...(spec.also ?? [])].join(", ")} } from "anwyn/${entry}";`,
    ...(spec.stylesheet !== false && own.has(entry) ? [`import "anwyn/${entry}.css";`] : []),
    "",
    open,
    ...(children ? [indent(children), `</${component}>`] : []),
  ].join("\n");
}
