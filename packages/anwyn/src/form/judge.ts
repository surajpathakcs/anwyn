// Which errors there are and in what order. No DOM, no React.
import type { Errors } from "./types";

/** One set of errors. Where two name the same field, the earlier set is believed. */
// eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- what `onSubmit` may answer with
export function merge(...sets: (Errors | null | undefined | void)[]): Errors {
  const all = new Map<string, string>();
  for (const set of sets) {
    for (const [name, message] of Object.entries(set ?? {})) {
      if (message && !all.has(name)) all.set(name, message);
    }
  }
  return Object.fromEntries(all);
}

/** Only the errors of the fields named. */
export function pick(errors: Errors, names: ReadonlySet<string>): Errors {
  return Object.fromEntries(Object.entries(errors).filter(([name]) => names.has(name)));
}

/** The names in error, by their place in the form. Those with no field come last, as they were given. */
export function inOrder(errors: Errors, places: readonly string[]): string[] {
  const at = (name: string): number => {
    const found = places.indexOf(name);
    return found < 0 ? places.length : found;
  };
  return Object.keys(errors)
    .filter((name) => errors[name])
    .sort((a, b) => at(a) - at(b));
}
