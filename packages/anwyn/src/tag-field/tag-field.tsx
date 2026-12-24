import { useRef, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { words } from "./labels";
import { SuggestionList } from "./suggestion-list";
import { Tag } from "./tag";
import { FormValue } from "../internal/form-value";
import type { TagFieldProps } from "./types";
import { useAfterPress } from "./use-after-press";
import { undoes, useLine } from "./use-line";
import { useSuggestions } from "./use-suggestions";
import { useTags } from "./use-tags";

const SEPARATORS = [",", "Enter"];

/** A field for several short things, each a tag in the line of your typing. */
export function TagField({
  label,
  value,
  defaultValue,
  onValueChange,
  max,
  separators = SEPARATORS,
  check,
  duplicates,
  suggestions,
  name,
  hint,
  error,
  labels: ownLabels,
  theme = "auto",
  required = false,
  disabled = false,
  readOnly = false,
  placeholder,
  id: ownId,
  className,
  style,
  ref,

  onBlur,
  onKeyDown,
  onPaste,
  onCompositionStart,
  onCompositionEnd,
  "aria-describedby": describedBy,
  ...rest
}: TagFieldProps): ReactElement {
  const madeId = useDomId("anwyn-tag");
  const id = ownId ?? madeId;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const leaving = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const setInput = useMergedRefs(ref, input);
  const labels = { ...words, ...ownLabels };
  const isFixed = disabled || readOnly;

  const tags = useTags(
    { box, input, leaving },
    { value, defaultValue, onValueChange, max, separators, check, duplicates, required, isFixed, labels },
  );
  const { line, gap, refusal, said } = tags;
  const list = useSuggestions({
    suggestions,
    tags: tags.tags,
    text: line.text,
    isFixed,
    box,
    panel,
    results: labels.results,
  });
  const typing = useLine({ input, box, tags, list, separators });
  const wrong = refusal ?? error;
  useNudge(box, wrong);

  const afterPress = useAfterPress(tags.leave);

  const goToLine = (): void => input.current?.focus();
  const isEmpty = tags.tags.length === 0 && line.text === "";
  const combobox = suggestions && {
    role: "combobox",
    "aria-autocomplete": "list" as const,
    "aria-expanded": list.isOpen,
    "aria-controls": list.isOpen ? `${id}-list` : undefined,
    "aria-activedescendant": list.active >= 0 ? `${id}-${list.active}` : undefined,
  };

  return (
    <div className={cx("anwyn-tag", className)} style={style} data-anwyn-theme={theme}>
      <div
        ref={box}
        className="anwyn-tag-box"
        data-anwyn-invalid={wrong ? "" : undefined}
        data-anwyn-empty={isEmpty ? "" : undefined}
        onPointerDown={(event) => {
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          event.currentTarget.style.setProperty("--anwyn-tag-x", `${x}px`);
        }}
        onMouseDown={(event) => {
          // Everything around the tags belongs to the line.
          if (event.target === input.current || !(event.target instanceof Element)) return;
          if (event.target.closest("button")) return;
          event.preventDefault();
          tags.goTo(null);
          goToLine();
        }}
        onClick={(event) => {
          if (suggestions && !(event.target instanceof Element && event.target.closest("button"))) list.open("all");
        }}
        onKeyDown={(event) => {
          const way = undoes(event);
          if (!way || event.defaultPrevented) return;
          event.preventDefault();
          tags.go(way);
        }}
        onBlur={(event) => {
          // The window lost the focus, and the field will have it again.
          if (event.target === document.activeElement || event.currentTarget.contains(event.relatedTarget)) return;
          event.currentTarget.style.removeProperty("--anwyn-tag-x");
          tags.unmark();
          tags.goTo(null);
          list.close();
        }}
      >
        <label htmlFor={id}>{label}</label>
        {tags.tags.length > 0 ? (
          <ul role="list" aria-label={labels.tags(label)}>
            {tags.tags.map((_, index) =>
              index === line.editing ? null : (
                <Tag
                  key={tags.ids[index]}
                  tags={tags}
                  index={index}
                  labels={labels}
                  disabled={disabled}
                  readOnly={readOnly}
                  help={`${id}-change`}
                  onType={goToLine}
                />
              ),
            )}
          </ul>
        ) : null}
        {/* It never moves in the page, only on it: a field that's moved loses its focus and the word being composed. */}
        <span
          className="anwyn-tag-line"
          data-anwyn-id="line"
          data-anwyn-text={line.text}
          data-anwyn-end={gap === tags.tags.length ? "" : undefined}
          style={{ order: gap * 2 }}
        >
          <input
            aria-invalid={wrong ? true : undefined}
            autoComplete="off"
            enterKeyHint="enter"
            {...rest}
            {...combobox}
            ref={setInput}
            id={id}
            type="text"
            data-anwyn-field={name}
            aria-required={required ? true : undefined}
            aria-describedby={
              cx(
                describedBy,
                wrong ? `${id}-error` : hint ? `${id}-hint` : null,
                tags.tags.length > 0 && `${id}-walk`,
              ) || undefined
            }
            disabled={disabled}
            readOnly={readOnly}
            placeholder={tags.tags.length === 0 ? placeholder : undefined}
            value={line.text}
            onChange={typing.onChange}
            onKeyDown={both(onKeyDown, typing.onKeyDown)}
            onPaste={both(onPaste, typing.onPaste)}
            onCompositionStart={both(onCompositionStart, typing.onCompositionStart)}
            onCompositionEnd={both(onCompositionEnd, typing.onCompositionEnd)}
            onBlur={both(onBlur, (event) => {
              if (event.target !== document.activeElement) afterPress();
            })}
          />
        </span>
        <span ref={leaving} className="anwyn-tag-leaving" aria-hidden="true" inert />
        <span className="anwyn-tag-ring" aria-hidden="true" />
      </div>
      {name ? (
        <FormValue
          {...tags.held}
          multiple
          name={name}
          form={rest.form}
          disabled={disabled}
          autoComplete={rest.autoComplete}
        />
      ) : null}
      <span id={`${id}-walk`} hidden>
        {labels.walk}
      </span>
      <span id={`${id}-change`} hidden>
        {labels.change}
      </span>
      <span aria-live="polite" style={{ ...srOnly, margin: 0 }}>
        {said.text ? <span key={said.count}>{said.text}</span> : null}
        {list.said ? <span key={list.said}>{list.said}</span> : null}
      </span>
      <FieldMessage prefix="anwyn-tag" id={id} hint={hint} error={wrong} />
      {list.phase === "closed" ? null : (
        <SuggestionList
          id={id}
          label={label}
          list={list}
          panel={panel}
          onPick={(tag) => {
            tags.pick(tag);
            if (line.text) list.close();
          }}
        />
      )}
    </div>
  );
}
