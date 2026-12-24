/** How long after a press the caret may still move by itself, in ms. */
const LATE = 300;

/**
 * Call it as a press on a text field begins, if focusing the field selects its text. Safari puts the caret where the
 * press was after that, even after the click, and what's typed would join the old text instead of taking its place.
 */
export function selectOnPress(field: HTMLInputElement): void {
  if (field === document.activeElement) return;
  const over = new AbortController();
  const { signal } = over;
  const again = (): void => {
    // Not if part of it was selected by the same press.
    if (field === document.activeElement && field.value && field.selectionStart === field.selectionEnd) field.select();
  };
  field.addEventListener(
    "click",
    () => {
      again();
      document.addEventListener("selectionchange", again, { signal });
      setTimeout(() => over.abort(), LATE);
    },
    { once: true, signal },
  );
  // From here on, the caret goes where it's put.
  for (const act of ["keydown", "beforeinput", "blur"]) field.addEventListener(act, () => over.abort(), { signal });
}
