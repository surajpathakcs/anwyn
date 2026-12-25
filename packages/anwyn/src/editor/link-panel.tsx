import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from "react";
import type { Box } from "../internal/place";
import { readAddress } from "./address";
import type { Core } from "./core";
import { insertText } from "./edit";
import { marksOf, setLink } from "./form";
import { caret, isSame, within, type Doc, type Span } from "./model";
import { rangeOf } from "./page";
import type { EditorLabels } from "./types";
import { useBeside } from "./use-beside";

/** Where a link is, or is to be. Without a length it's written there. */
export interface Linking extends Span {
  link: string | null;
  isEditing: boolean;
  /** The text it's a place in. */
  doc: Doc;
}

interface LinkPanelProps {
  core: Core;
  linking: Linking;
  labels: EditorLabels;
  text: RefObject<HTMLElement | null>;
  onEdit: () => void;
  onClose: () => void;
}

export function LinkPanel({ core, linking, labels, text, onEdit, onClose }: LinkPanelProps): ReactElement {
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const [isWrong, setWrong] = useState(false);
  const { from, to, link, isEditing } = linking;
  const spanNow = (): Span => ({ from: within(core.look().doc, from), to: within(core.look().doc, to) });
  const rangeNow = (): Range | null => {
    const span = spanNow();
    return text.current && rangeOf(text.current, span.from, span.to);
  };
  useBeside({
    panel,
    text,
    isOpen: true,
    side: "bottom",
    boxOf: (): Box | null => {
      const range = rangeNow();
      const box = range?.getBoundingClientRect();
      // An empty line has no box of its own.
      return box && (box.height > 0 || !text.current)
        ? box
        : ((range?.startContainer.parentElement ?? text.current)?.getBoundingClientRect() ?? null);
    },
    onAway: onClose,
  });

  // The field has the browser's own selection now, so what's being linked is shown in another way.
  useEffect(() => {
    if (!isEditing) return;
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, [isEditing]);
  useEffect(() => {
    if (!isEditing) return;
    const range = rangeNow();
    if (!range || range.collapsed || typeof Highlight === "undefined") return;
    CSS.highlights.set("anwyn-editor", new Highlight(range));
    return () => void CSS.highlights.delete("anwyn-editor");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when the field comes, and when the words move
  }, [isEditing, from, to]);

  const put = (address: string | null, typed = ""): void => {
    const { doc, sel, style } = core.look();
    const span = spanNow();
    onClose();
    core.focus();
    if (!isSame(span.from, span.to))
      core.change({ doc: setLink(doc, span, address), sel: address === null ? sel : caret(span.to) });
    else if (address !== null) {
      const marks = style?.marks ?? marksOf(doc, sel);
      const { doc: next, caret: at } = insertText(doc, span, typed, { marks, link: address });
      core.change({ doc: next, sel: caret(at), style: { marks, link: null } });
    }
  };
  const save = (): void => {
    const typed = field.current?.value.trim() ?? "";
    if (typed === "" && link !== null) {
      put(null);
      return;
    }
    const address = typed === link ? link : readAddress(typed);
    if (address === null) {
      setWrong(true);
      field.current?.focus();
    } else put(address, typed);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation(); // a dialog around it stays open
      onClose();
      core.focus();
    } else if (event.key === "Enter" && event.target === field.current) {
      event.preventDefault(); // or the form around it would be sent
      save();
    }
  };

  return (
    <div
      ref={panel}
      popover="manual"
      role="dialog"
      aria-label={labels.link}
      className="anwyn-editor-link"
      onKeyDown={onKeyDown}
      onMouseDown={(event) => {
        if (event.target !== field.current) event.preventDefault();
      }}
    >
      {isEditing ? (
        <>
          <input
            ref={field}
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            defaultValue={link?.replace(/^mailto:/, "") ?? ""}
            placeholder="https://"
            dir="ltr"
            aria-label={labels.address}
            aria-invalid={isWrong || undefined}
            aria-describedby={isWrong ? `${id}-wrong` : undefined}
            onChange={() => setWrong(false)}
          />
          <button type="button" onClick={save}>
            {labels.save}
          </button>
          <p id={`${id}-wrong`} aria-live="polite">
            {isWrong ? labels.wrong : null}
          </p>
        </>
      ) : (
        <>
          <a href={link ?? undefined} target="_blank" rel="noopener noreferrer" dir="ltr">
            {link?.replace(/^(?:https?:\/\/|mailto:|tel:)/, "").replace(/\/$/, "")}
          </a>
          <button type="button" onClick={onEdit}>
            {labels.edit}
          </button>
          <button type="button" onClick={() => put(null)}>
            {labels.unlink}
          </button>
        </>
      )}
    </div>
  );
}
