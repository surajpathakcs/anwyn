import { useRef, type ReactElement, type RefObject } from "react";
import type { Box } from "../internal/place";
import { useIsoLayoutEffect } from "../internal/ref";
import type { Note, Placed } from "./note";
import type { MentionFieldProps } from "./types";

interface LayerProps extends Pick<MentionFieldProps, "dir" | "lang"> {
  note: Note;
  layer: RefObject<HTMLDivElement | null>;
}

/**
 * The same words as in the text area, behind it and unseen: they're what it gets its height from, and what tells where
 * a letter stands. They're one piece of text, as they are in the text area. Cut up into names and the rest they'd each be
 * rounded to a sixteenth of a pixel, and one line in two thousand would break somewhere else.
 */
export function Layer({ note, layer, ...rest }: LayerProps): ReactElement {
  const beds = useRef<HTMLDivElement>(null);
  const gauge = useRef<HTMLSpanElement>(null);
  const { names } = note;

  useIsoLayoutEffect(() => {
    const [words, under] = [layer.current, beds.current];
    if (!words || !under) return;
    const draw = (): void => drawBeds(words, under, names);
    draw();
    if (names.length === 0) return;
    // The words tell of another width, in which lines break elsewhere; the gauge of all else that moves a letter.
    const watcher = new ResizeObserver(draw);
    watcher.observe(words);
    if (gauge.current) watcher.observe(gauge.current, { box: "border-box" });
    return () => watcher.disconnect();
  });

  return (
    <>
      <div ref={beds} className="anwyn-mention-beds" aria-hidden="true" />
      {/* All in one line, so that its width changes with the spacing, the weight, the font and the direction. */}
      <span className="anwyn-mention-gauge" aria-hidden="true">
        <span ref={gauge} data-anwyn-text={names.length > 0 ? note.text : undefined} />
      </span>
      {/* A last line with nothing on it yet has no height of its own, hence the space without width. */}
      <div {...rest} ref={layer} className="anwyn-mention-layer" aria-hidden="true">{`${note.text}\u200b`}</div>
    </>
  );
}

function rangeOf(layer: HTMLElement, start: number, end: number): Range | null {
  const text = layer.firstChild;
  // jsdom's ranges have no place
  if (!(text instanceof Text) || end > text.length || !("getClientRects" in Range.prototype)) return null;
  const range = document.createRange();
  range.setStart(text, start);
  range.setEnd(text, end);
  return range;
}

/**
 * Another font, or a space at the end of a line, has a box to itself. This makes one of all that touch, or nearly do:
 * Safari leaves out what `word-spacing` adds.
 */
function linesOf(boxes: Iterable<Box> = []): Box[] {
  const lines: Box[] = [];
  for (const { left, top, width, height } of boxes) {
    const last = lines.at(-1);
    const isBeside =
      last !== undefined &&
      Math.abs(top + height / 2 - last.top - last.height / 2) < last.height / 2 &&
      left <= last.left + last.width + height / 2 &&
      last.left <= left + width + height / 2;
    if (!isBeside) {
      lines.push({ left, top, width, height });
      continue;
    }
    const right = Math.max(last.left + last.width, left + width);
    last.left = Math.min(last.left, left);
    last.width = right - last.left;
  }
  return lines;
}

/** One for each line that a name is on, in parts of the whole, so that nothing changes when the field is scaled. */
function drawBeds(layer: HTMLElement, beds: HTMLElement, names: readonly Placed[]): void {
  const all = layer.getBoundingClientRect();
  const boxes = names.flatMap(({ start, end }) => linesOf(rangeOf(layer, start, end)?.getClientRects()));
  while (beds.childElementCount > boxes.length) beds.lastElementChild?.remove();
  while (beds.childElementCount < boxes.length) beds.append(document.createElement("span"));
  boxes.forEach((box, index) => {
    const bed = beds.children.item(index);
    if (!(bed instanceof HTMLElement)) return;
    const part = (length: number, of: number): string => `${(length / of) * 100}%`;
    bed.style.left = part(box.left - all.left, all.width);
    bed.style.top = part(box.top - all.top, all.height);
    bed.style.width = part(box.width, all.width);
    bed.style.height = part(box.height, all.height);
  });
}

/** Where the letter at this place in the text stands on the screen. */
export function letterAt(layer: HTMLElement, at: number): Box | null {
  return rangeOf(layer, at, at + 1)?.getBoundingClientRect() ?? null;
}
