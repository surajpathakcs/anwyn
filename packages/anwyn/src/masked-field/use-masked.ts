// What has been typed into the mask, and everyone who has to know of it.
import { useRef, useState, type RefObject } from "react";
import { useFormValue, type Held } from "../internal/form-value";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { refuse } from "../internal/refuse";
import type { Edit } from "../internal/typed-text";
import { useTypedText } from "../internal/use-typed-text";
import { fillWith } from "./fill";
import { held as heldBy, maskFor, write, type Cell, type Shape } from "./mask";
import type { MaskedFieldLabels, MaskedFieldProps } from "./types";

type Options = Pick<
  MaskedFieldProps,
  "mask" | "value" | "defaultValue" | "onValueChange" | "submit" | "required" | "pad" | "read"
> & { labels: MaskedFieldLabels };

interface Masked {
  cells: readonly Cell[];
  shape: Shape;
  field: ReturnType<typeof useTypedText>;
  /** What was last turned away, to be said. `count` tells one from the next. */
  refused: { text: string; count: number } | null;
  held: Held;
}

/** What `plain` is as the mask can hold it, in its shape. */
function shapeOf(mask: MaskedFieldProps["mask"], given: string): { cells: Cell[]; plain: string; shape: Shape } {
  const cells = maskFor(mask, given);
  const plain = heldBy(cells, given);
  return { cells, plain, shape: write(cells, plain) };
}

export function useMasked(
  input: RefObject<HTMLInputElement | null>,
  box: RefObject<HTMLElement | null>,
  options: Options,
): Masked {
  const { mask, value: given, defaultValue = "", submit = "plain", required = false, labels } = options;
  const [own, setOwn] = useState(defaultValue);
  const [refused, setRefused] = useState<Masked["refused"]>(null);
  const { cells, plain, shape } = shapeOf(mask, given ?? own);
  const now = useLatest({ ...options, plain, defaultValue });
  const said = useRef(plain);
  /** How much of a beginning such as +44 has been typed by hand. */
  const gone = useRef(0);
  useIsoLayoutEffect(() => {
    said.current = plain;
  });

  const wrong = plain === "" ? (required ? labels.required : "") : shape.complete ? "" : labels.incomplete;
  useIsoLayoutEffect(() => {
    input.current?.setCustomValidity(wrong);
  }, [input, wrong]);

  const put = (next: string): void => {
    if (next === said.current) return;
    said.current = next;
    setOwn(next);
    const { shape } = shapeOf(now.current.mask, next);
    now.current.onValueChange?.(next, { shown: shape.text, complete: shape.complete });
  };
  const sent = (plain: string): string => (submit === "shown" ? shapeOf(mask, plain).shape.text : plain);
  const { ask, held } = useFormValue([sent(plain)], ([text]) => {
    // It came from here, with any gaps it had.
    const next = submit === "shown" ? fillWith(mask, "", { start: 0, end: 0, text }) : null;
    put(next?.refused === null ? next.plain : heldBy(maskFor(mask, text), text));
  });
  const set = (next: string): void => {
    ask([sent(next)]);
    put(next);
  };

  const field = useTypedText(input, {
    written: shape,
    state: plain,
    onEdit: (edit: Edit) => {
      const { mask, plain, pad, read } = now.current;
      const isWhole = edit.text.length > 1 && edit.start === 0 && edit.end === Array.from(plain).length;
      const text = isWhole && read ? read(edit.text) : edit.text;
      const next = fillWith(mask, plain, { ...edit, text }, { pad, gone: gone.current });
      gone.current = next.gone;
      if (next.refused === null) setRefused(null);
      else {
        const text = next.refused;
        refuse(box.current);
        setRefused((last) => ({ text, count: (last?.count ?? 0) + 1 }));
      }
      set(next.plain);
      return next.caret;
    },
    onRestore: set,
    onReset: () => put(heldBy(maskFor(now.current.mask, now.current.defaultValue), now.current.defaultValue)),
  });

  return { cells, shape, field, refused, held };
}
