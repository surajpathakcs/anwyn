// What may be remembered, and how it is written down. No DOM, no React.

export interface Kept {
  name: string;
  type: string;
  autocomplete: string;
  value: string;
  checked: boolean;
}

/** Values by field name. A box or a radio lists the values that are ticked, which may be none. */
export type Saved = Record<string, string[]>;

const never = new Set(["password", "file", "hidden", "submit", "button", "reset", "image"]);
const secret = /(^|\s)(off|cc-\S+|current-password|new-password|one-time-code)(\s|$)/i;

export const mayKeep = ({ name, type, autocomplete }: Pick<Kept, "name" | "type" | "autocomplete">): boolean =>
  name !== "" && !never.has(type) && !secret.test(autocomplete);

export const ticks = (type: string): boolean => type === "checkbox" || type === "radio";

export function pack(fields: readonly Kept[]): Saved {
  const saved = new Map<string, string[]>();
  for (const field of fields) {
    if (!mayKeep(field)) continue;
    const list = saved.get(field.name) ?? [];
    if (!ticks(field.type) || field.checked) list.push(field.value);
    saved.set(field.name, list);
  }
  return Object.fromEntries(saved);
}

/** What was written down, or nothing if it isn't ours to read. */
export function unpack(text: string | null): Saved {
  try {
    const data: unknown = JSON.parse(text ?? "{}");
    if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter(
        (entry): entry is [string, string[]] =>
          Array.isArray(entry[1]) && entry[1].every((value) => typeof value === "string"),
      ),
    );
  } catch {
    return {};
  }
}
