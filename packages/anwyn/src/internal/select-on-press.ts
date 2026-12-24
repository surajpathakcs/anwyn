/**
 * Call it as a press on a text field begins, if focusing the field selects its text. Safari puts the caret where the
 * press was after that, and what's typed would join the old text instead of taking its place.
 */
export function selectOnPress(field: HTMLInputElement): void {
  if (field === document.activeElement) return;
  field.addEventListener(
    "click",
    () => {
      // Not if part of it was selected by the same press.
      if (field === document.activeElement && field.selectionStart === field.selectionEnd) field.select();
    },
    { once: true },
  );
}
