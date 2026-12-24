// Keeps what's typed in sessionStorage and puts it back. No React.
import { fieldsIn, type Field } from "./fields";
import { mayKeep, pack, ticks, unpack, type Kept } from "./keep";

const keyOf = (name: string): string => `anwyn-form:${name}`;

/** A password that is being shown is a text field for the while, and still a password. */
const passwords = new WeakSet<Field>();

function read(form: HTMLFormElement, field: Field): Kept {
  if (field.type === "password") passwords.add(field);
  return {
    name: field.name,
    type: passwords.has(field) ? "password" : field.type,
    autocomplete: field.getAttribute("autocomplete") ?? form.getAttribute("autocomplete") ?? "",
    value: field.value,
    checked: field instanceof HTMLInputElement && field.checked,
  };
}

function listOf(form: HTMLFormElement): Kept[] {
  return fieldsIn(form).flatMap((field) => {
    const kept = read(form, field);
    if (!(field instanceof HTMLSelectElement) || !field.multiple) return [kept];
    return [...field.selectedOptions].map((option) => ({ ...kept, value: option.value }));
  });
}

/** Storage that throws, or isn't there, is no trouble. */
export function save(form: HTMLFormElement, name: string): void {
  try {
    sessionStorage.setItem(keyOf(name), JSON.stringify(pack(listOf(form))));
  } catch {
    // Full, or turned off.
  }
}

export function forget(name: string): void {
  try {
    sessionStorage.removeItem(keyOf(name));
  } catch {
    // Turned off.
  }
}

/** Sets values the way React hears them: the element's own setter and an input event, or a click on a box. */
export function restore(form: HTMLFormElement, name: string): void {
  let text: string | null;
  try {
    text = sessionStorage.getItem(keyOf(name));
  } catch {
    return;
  }
  const saved = unpack(text);
  const used = new Map<string, number>();
  for (const field of fieldsIn(form)) {
    if (!Object.hasOwn(saved, field.name) || !mayKeep(read(form, field))) continue;
    const values = saved[field.name];
    if (field instanceof HTMLInputElement && ticks(field.type)) {
      const on = values.includes(field.value);
      // A radio is unticked by ticking another.
      if (field.checked !== on && (on || field.type === "checkbox")) field.click();
    } else if (field instanceof HTMLSelectElement && field.multiple) {
      for (const option of field.options) option.selected = values.includes(option.value);
      field.dispatchEvent(new window.Event("change", { bubbles: true }));
    } else {
      const at = used.get(field.name) ?? 0;
      used.set(field.name, at + 1);
      if (at >= values.length || values[at] === field.value) continue;
      const proto = Object.getPrototypeOf(field) as object;
      Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, values[at]);
      field.dispatchEvent(new window.Event(field instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    }
  }
}
