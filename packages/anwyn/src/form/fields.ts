// Reads the form's own fields from the page. No React.
import type { Errors } from "./types";

export type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export const isField = (el: unknown): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

export const fieldsIn = (scope: ParentNode): Field[] => [...scope.querySelectorAll<Field>("input, textarea, select")];

/** What a field's errors go by: its name, or failing that its id. */
export const nameOf = (field: Field): string => field.name || field.id;

export const groupOf = (scope: ParentNode, name: string): Field[] =>
  fieldsIn(scope).filter((field) => nameOf(field) === name);

/** The first of that name that can be gone to. */
export const targetOf = (scope: ParentNode, name: string): Field | undefined =>
  groupOf(scope, name).find((field) => field.type !== "hidden" && !field.disabled);

/** The browser's own rules, in its own words. */
export function browserErrors(scope: ParentNode): Errors {
  const found = new Map<string, string>();
  for (const field of fieldsIn(scope)) {
    const name = nameOf(field);
    if (name && !found.has(name) && field.willValidate && !field.checkValidity()) {
      found.set(name, field.validationMessage);
    }
  }
  return Object.fromEntries(found);
}

function textWithout(node: Node): string {
  if (node instanceof Element && node.matches("input, textarea, select, .anwyn-form-note, [aria-hidden='true']")) {
    return "";
  }
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  return [...node.childNodes].map(textWithout).join("");
}

/** What a person would call the field. */
export function wordsOf(scope: ParentNode, name: string): string {
  const field = targetOf(scope, name);
  if (!field) return "";
  const legend = groupOf(scope, name).length > 1 ? field.closest("fieldset")?.querySelector("legend") : null;
  const label = legend ?? field.labels?.[0];
  const words = [label ? textWithout(label) : "", field.getAttribute("aria-label") ?? ""];
  return words.map((text) => text.trim()).find(Boolean) ?? name;
}
