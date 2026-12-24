import { useRef, type CSSProperties, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { FormValue } from "../internal/form-value";
import type { Box } from "../internal/place";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { words } from "./labels";
import { Layer, letterAt } from "./layer";
import { OptionList } from "./option-list";
import type { MentionFieldProps } from "./types";
import { useAsking } from "./use-asking";
import { useClip } from "./use-clip";
import { useGlide, useReveal } from "./use-glide";
import { useNote } from "./use-note";

/** A text area in which a name can be brought up by a letter such as "@", and is then one thing. */
export function MentionField({
  label,
  triggers,
  value,
  defaultValue,
  onValueChange,
  minRows = 3,
  maxRows = 12,
  hint,
  error,
  labels: ownLabels,
  theme = "auto",
  name,
  placeholder = " ",
  id: ownId,
  className,
  style,
  ref,
  onKeyDown,
  onSelect,
  onBlur,
  "aria-describedby": describedBy,
  ...rest
}: MentionFieldProps): ReactElement {
  const madeId = useDomId("anwyn-mention");
  const id = ownId ?? madeId;
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const setArea = useMergedRefs(ref, area);
  const labels = { ...words, ...ownLabels };

  const notes = useNote({ area, value, defaultValue, onValueChange, triggers: Object.keys(triggers) });
  const { note } = notes;
  useGlide(scroller, note.text);
  const caretLine = (): Box | null => {
    const el = area.current;
    return el && layer.current && el === document.activeElement ? letterAt(layer.current, el.selectionEnd) : null;
  };
  useReveal(scroller, caretLine, note.text);
  const wrong = notes.unfit === null ? error : labels.full(notes.unfit);
  useNudge(box, wrong);
  const clip = useClip(notes, Object.keys(triggers));

  const spotOf = (at: number): Box | null => {
    const [view, letter] = [scroller.current, layer.current && letterAt(layer.current, at)];
    if (!view) return null;
    if (!letter) return view.getBoundingClientRect();
    const { top, bottom } = view.getBoundingClientRect();
    // While it's still growing, a new line has yet to be uncovered.
    const isGrowing = view.style.overflow === "clip";
    const isSeen = letter.top + letter.height > top + 1 && (isGrowing || letter.top < bottom - 1);
    return isSeen ? letter : null;
  };
  const asking = useAsking({ notes, triggers, labels, box, panel, spotOf });
  const rows = { "--anwyn-mention-min": minRows, "--anwyn-mention-max": Math.max(minRows, maxRows) } as CSSProperties;

  return (
    <div className={cx("anwyn-mention", className)} style={style} data-anwyn-theme={theme}>
      <div
        ref={box}
        className="anwyn-mention-box"
        data-anwyn-invalid={wrong ? "" : undefined}
        onPointerDown={(event) => {
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          event.currentTarget.style.setProperty("--anwyn-mention-x", `${x}px`);
        }}
        onMouseDown={(event) => {
          // The strip around the words belongs to the field too.
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          area.current?.focus();
        }}
      >
        <div ref={scroller} className="anwyn-mention-view" style={rows}>
          <Layer note={note} layer={layer} dir={rest.dir} lang={rest.lang} />
          <textarea
            aria-invalid={error ? true : undefined}
            {...rest}
            ref={setArea}
            id={id}
            rows={1}
            data-anwyn-field={name}
            value={note.text}
            // The label rests while the placeholder is showing, so there must always be one.
            placeholder={placeholder === "" ? " " : placeholder}
            aria-describedby={cx(describedBy, wrong ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-controls={asking.isOpen ? `${id}-list` : undefined}
            aria-activedescendant={asking.active >= 0 ? `${id}-${asking.active}` : undefined}
            onChange={(event) => {
              const el = event.currentTarget;
              const { inputType } = event.nativeEvent as Partial<InputEvent>;
              const next = notes.take(el, inputType);
              asking.onText(next, el.selectionStart, inputType);
            }}
            onCopy={both(rest.onCopy, clip.onCopy)}
            onCut={both(rest.onCut, clip.onCut)}
            onPaste={both(rest.onPaste, clip.onPaste)}
            onDragStart={both(rest.onDragStart, clip.onDragStart)}
            onDrop={both(rest.onDrop, clip.onDrop)}
            onSelect={both(onSelect, asking.onSelect)}
            onKeyDown={both(onKeyDown, asking.onKeyDown)}
            onBlur={both(onBlur, (event) => {
              // The window lost the focus, and the field will have it again.
              if (event.target !== document.activeElement) asking.close();
            })}
          />
        </div>
        <label htmlFor={id}>{label}</label>
        <span className="anwyn-mention-ring" aria-hidden="true" />
      </div>
      {name ? <FormValue {...notes.held} name={name} form={rest.form} disabled={rest.disabled} /> : null}
      <span aria-live="polite" style={{ ...srOnly, margin: 0 }}>
        {asking.said}
      </span>
      <FieldMessage prefix="anwyn-mention" id={id} hint={hint} error={wrong} />
      {asking.phase === "closed" ? null : (
        <OptionList id={id} label={labels.list(label)} asking={asking} labels={labels} panel={panel} />
      )}
    </div>
  );
}
