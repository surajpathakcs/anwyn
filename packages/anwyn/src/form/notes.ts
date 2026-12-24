// Writes the error beneath a field that shows none of its own, and takes it away again. No React.
import { controlsOf, labelsOf } from "./fields";
import type { Errors } from "./types";

interface Note {
  el: HTMLParagraphElement;
  /** Each field it speaks for, with the aria-invalid it had before. */
  fields: Map<HTMLElement, string | null>;
}

export type Notes = Map<string, Note>;

const tokens = (field: HTMLElement): string[] =>
  (field.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);

function describe(field: HTMLElement, id: string, on: boolean): void {
  const list = tokens(field).filter((token) => token !== id);
  if (on) list.push(id);
  if (list.length) field.setAttribute("aria-describedby", list.join(" "));
  else field.removeAttribute("aria-describedby");
}

/** Whether an element is only there to serve this field: its label, its picture, a few small words. */
const serves = (el: Element, group: readonly HTMLElement[]): boolean =>
  el.matches("label, small, svg, br, [aria-hidden='true'], .anwyn-form-note, [data-anwyn-value]") ||
  group.some((field) => labelsOf(field).some((label) => el.contains(label))) ||
  group.some((field) => el.contains(field));

/** What the note goes after: the field or its whole control, its label, or the box that holds nothing but those. */
function placeOf(group: readonly HTMLElement[]): Element {
  const last = group[group.length - 1];
  const whole = last.dataset.anwynField === undefined ? last : (last.closest("[data-anwyn-theme]") ?? last);
  let at: Element = whole.closest("label") ?? whole;
  for (let up = at.parentElement; up && !up.matches("form, fieldset"); up = up.parentElement) {
    const inner = at;
    if (![...up.children].every((child) => child === inner || serves(child, group))) break;
    at = up;
  }
  return at;
}

function drop(note: Note): void {
  for (const [field, before] of note.fields) {
    describe(field, note.el.id, false);
    if (before === null) field.removeAttribute("aria-invalid");
    else field.setAttribute("aria-invalid", before);
  }
  note.el.remove();
}

export function clearNotes(notes: Notes): void {
  notes.forEach(drop);
  notes.clear();
}

/** Makes the notes match the errors. Safe to run after every render. */
export function syncNotes(form: HTMLFormElement, errors: Errors, notes: Notes, prefix: string): void {
  for (const [name, note] of notes) {
    if (errors[name] && [...note.fields.keys()].every((field) => form.contains(field))) continue;
    drop(note);
    notes.delete(name);
  }
  for (const [name, message] of Object.entries(errors)) {
    if (!message) continue;
    let note = notes.get(name);
    if (!note) {
      const group = controlsOf(form, name);
      // A field that says it's wrong by itself shows its own words.
      if (!group.length || group.some((field) => field.getAttribute("aria-invalid") === "true")) continue;
      const el = form.ownerDocument.createElement("p");
      el.className = "anwyn-form-note";
      el.id = `${prefix}-note-${name.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
      placeOf(group).after(el);
      note = { el, fields: new Map(group.map((field) => [field, field.getAttribute("aria-invalid")])) };
      notes.set(name, note);
    }
    if (note.el.textContent !== message) note.el.textContent = message;
    for (const field of note.fields.keys()) {
      field.setAttribute("aria-invalid", "true");
      describe(field, note.el.id, true);
    }
  }
}
