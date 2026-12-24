// Lets a form hear of a change that a script made, the way it hears of one made by hand.

/** A native event that bubbles, so that a form's own listeners and React's both hear it. */
export function tell(el: HTMLElement, type: "input" | "change"): void {
  el.dispatchEvent(new window.Event(type, { bubbles: true }));
}

/** Writes into a real field as a hand would. React ignores a value that went through its own setter. */
export function enter(field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  const proto = Object.getPrototypeOf(field) as object;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
  tell(field, field instanceof HTMLSelectElement ? "change" : "input");
}
