// Any data as a few readable lines. It may be cut short, go round in circles or throw. Pure.

export interface Row {
  /** Changes with nothing but the place. */
  key: string;
  depth: number;
  name: string;
  /** Empty when what's in it follows. */
  value: string;
}

const DEEP = 4;
const MOST = 40;
const LONG = 400;

const cut = (text: string, most: number): string => (text.length > most ? `${text.slice(0, most)}…` : text);

/** What a tool is given often comes as JSON in a string. Half of one stays a string. */
function parsed(input: unknown): unknown {
  if (typeof input !== "string" || !/^\s*[[{]/.test(input)) return input;
  try {
    return JSON.parse(input) as unknown;
  } catch {
    return input;
  }
}

/** The names and values inside, or null if it's a value itself. */
function inside(value: unknown): [string, unknown][] | null {
  if (typeof value !== "object" || value === null || value instanceof Date) return null;
  if (value instanceof Map) return [...(value as Map<unknown, unknown>)].map(([name, item]) => [plain(name), item]);
  if (value instanceof Set) return [...(value as Set<unknown>)].map((item, i) => [String(i + 1), item]);
  if (Array.isArray(value)) return value.map((item: unknown, i) => [String(i + 1), item]);
  return Object.keys(value).map((name) => {
    try {
      return [name, (value as Record<string, unknown>)[name]];
    } catch {
      return [name, "…"]; // a getter that throws
    }
  });
}

function plain(value: unknown): string {
  try {
    if (value === "") return "“”";
    if (value instanceof Date) return value.toISOString();
    return cut(typeof value === "object" && value !== null ? "…" : String(value), LONG);
  } catch {
    return "…";
  }
}

const isPlainList = (value: unknown): value is unknown[] =>
  Array.isArray(value) && value.length > 0 && value.length <= 8 && value.every((item) => inside(item) === null);

/** The whole of it, line by line. */
export function rowsOf(input: unknown): Row[] {
  const rows: Row[] = [];
  const walk = (value: unknown, depth: number, path: string): void => {
    for (const [name, item] of inside(value) ?? []) {
      const key = `${path}/${name}`;
      if (rows.length >= MOST) {
        if (rows[rows.length - 1].name !== "…") rows.push({ key: "more", depth: 0, name: "…", value: "" });
        return;
      }
      const within = inside(item);
      const short = isPlainList(item) ? item.map(plain).join(", ") : within?.length === 0 ? "none" : null;
      const flat = within === null || short !== null || depth >= DEEP - 1;
      rows.push({ key, depth, name, value: flat ? (short ?? plain(item)) : "" });
      if (!flat) walk(item, depth + 1, key);
    }
  };
  try {
    walk(parsed(input), 0, "");
  } catch {
    return []; // a proxy, or something as odd
  }
  return rows;
}

/** The start of it, on one line. */
export function brief(input: unknown): string {
  try {
    const value = parsed(input);
    const items = inside(value);
    if (items === null) return cut(plain(value), 120);
    const list = Array.isArray(value) || value instanceof Set;
    const parts = items.slice(0, 6).map(([name, item]) => {
      const text = isPlainList(item) ? item.map(plain).join(", ") : plain(item);
      return list ? text : `${name}: ${text}`;
    });
    return cut(parts.join(" · "), 120);
  } catch {
    return "…";
  }
}
