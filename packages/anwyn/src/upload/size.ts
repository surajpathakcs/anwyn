const units = ["B", "KB", "MB", "GB", "TB"];

/** A file's size in thousands, as file managers on phones and Macs count it. */
export function formatSize(bytes: number): string {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  const digits = unit > 0 && value < 9.95 ? 1 : 0;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

/** The ending, without its dot, or "" when there is none. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1) : "";
}

/** Parts a name so that the start can be cut short while the end stays in sight. */
export function splitName(name: string): [head: string, tail: string] {
  const extension = extensionOf(name);
  const keep = Math.min(name.length, (extension ? Math.min(extension.length, 8) + 1 : 0) + 4);
  return [name.slice(0, name.length - keep), name.slice(name.length - keep)];
}
