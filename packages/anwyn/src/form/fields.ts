// Reads the form's own fields from the page. No React.
import type { Errors } from "./types";

export type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export const isField = (el: unknown): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

export const fieldsIn = (scope: ParentNode): Field[] => [...scope.querySelectorAll<Field>("input, textarea, select")];

/** What a field's errors go by: its name or that of the field it stands for, or failing those its id. */
export const nameOf = (field: Field): string => field.name || (field.dataset.anwynField ?? field.id);

export const groupOf = (scope: ParentNode, name: string): Field[] =>
  fieldsIn(scope).filter((field) => nameOf(field) === name);

/** What a person sees of that name: the control that stands for the field, or else the fields themselves. */
export function controlsOf(scope: ParentNode, name: string): HTMLElement[] {
  const faces = [...scope.querySelectorAll<HTMLElement>("[data-anwyn-field]")].filter(
    (el) => el.dataset.anwynField === name,
  );
  if (faces.length) return faces;
  return groupOf(scope, name).filter((field) => field.type !== "hidden");
}

/** The first of that name that can be gone to. */
export const targetOf = (scope: ParentNode, name: string): HTMLElement | undefined =>
  controlsOf(scope, name).find((el) => !el.matches(":disabled"));

export const labelsOf = (el: HTMLElement): HTMLLabelElement[] =>
  isField(el) || el instanceof HTMLButtonElement ? [...(el.labels ?? [])] : [];

/** The browser's own rules, in its own words. Read quietly: checkValidity() has some controls take the focus. */
export function browserErrors(scope: ParentNode): Errors {
  const found = new Map<string, string>();
  for (const field of fieldsIn(scope)) {
    const name = nameOf(field);
    if (name && !found.has(name) && field.willValidate && !field.validity.valid) {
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
  const legend = controlsOf(scope, name).length > 1 ? field.closest("fieldset")?.querySelector("legend") : null;
  const by = field.getAttribute("aria-labelledby")?.split(/\s+/)[0];
  const label = legend ?? labelsOf(field).at(0) ?? (by ? field.ownerDocument.getElementById(by) : null);
  const words = [label ? textWithout(label) : "", field.getAttribute("aria-label") ?? ""];
  return words.map((text) => text.trim()).find(Boolean) ?? name;
}
