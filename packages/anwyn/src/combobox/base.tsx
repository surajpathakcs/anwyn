// The label, the field and the list, put together.
import type { ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { FormValue } from "../internal/form-value";
import { selectOnPress } from "../internal/select-on-press";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Ends } from "./ends";
import { List } from "./list";
import { Tags } from "./tags";
import { useCombobox, type BaseProps } from "./use-combobox";
import { useKeys } from "./use-keys";

export function Base(props: BaseProps): ReactElement {
  const {
    multiple,
    values,
    max,
    onValues,
    onReset,
    options,
    label,
    placeholder,
    onSearch,
    onCreate,
    loading = false,
    name,
    required = false,
    disabled = false,
    message,
    labels,
    theme = "auto",
    className,
    ref,
    onBlur,
    ...rest
  } = props;
  const combo = useCombobox({
    multiple,
    values,
    max,
    onValues,
    onReset,
    options,
    onSearch,
    onCreate,
    loading,
    required,
    disabled,
    labels,
  });
  const press = useKeys(combo, { multiple, values, disabled });
  const { id, root, box, input, words, chosen, rows, active, query, text, phase, isOpen, marked, said, held } = combo;
  const { point, gone, type, open, close, back, choose, remove, clear, settle } = combo;
  const merged = useMergedRefs(root, ref);

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-combobox", className)}
      data-anwyn-theme={theme}
      data-disabled={disabled || undefined}
      onBlur={both(onBlur, (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) settle();
      })}
    >
      <label className="anwyn-combobox-label" htmlFor={id}>
        {label}
      </label>
      <div
        ref={box}
        className="anwyn-combobox-field"
        data-multiple={multiple || undefined}
        data-invalid={message ? "" : undefined}
        data-loading={loading || undefined}
        onMouseDown={(event) => {
          // The input keeps the focus and its own caret; anywhere else would take them.
          if (event.target === input.current && document.activeElement === input.current) return;
          event.preventDefault();
          back();
        }}
        onClick={(event) => {
          if (!(event.target instanceof Element && event.target.closest("button"))) open();
        }}
      >
        {multiple && chosen.length > 0 ? (
          <Tags
            name={words.chosen(label)}
            chosen={chosen}
            marked={marked}
            disabled={disabled}
            remove={words.remove}
            onRemove={remove}
            onBack={back}
          />
        ) : null}
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={isOpen ? `${id}-list` : undefined}
          aria-activedescendant={isOpen && active >= 0 ? `${id}-${active}` : undefined}
          data-anwyn-field={name}
          aria-required={required || undefined}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          placeholder={multiple && values.length > 0 ? undefined : placeholder}
          value={text}
          onPointerDown={(event) => {
            if (!multiple) selectOnPress(event.currentTarget);
          }}
          onFocus={(event) => {
            if (!multiple) event.currentTarget.select();
          }}
          onChange={(event) => type(event.currentTarget.value)}
          onKeyDown={press}
        />
        <Ends
          clearable={!multiple && !!text && !disabled}
          open={isOpen}
          disabled={disabled}
          words={words}
          onClear={() => {
            back();
            clear();
          }}
          onToggle={() => {
            back();
            if (isOpen) close();
            else open();
          }}
        />
      </div>
      {message ? (
        <div id={`${id}-message`} className="anwyn-combobox-message">
          {message}
        </div>
      ) : null}
      <div aria-live="polite" style={srOnly}>
        {said}
      </div>
      {name === undefined ? null : <FormValue {...held} multiple name={name} disabled={disabled} />}
      {phase === "closed" || disabled ? null : (
        <List
          field={box}
          id={id}
          label={label}
          multiple={multiple}
          rows={rows}
          active={active}
          query={query}
          loading={loading}
          empty={words.empty}
          leaving={phase === "leaving"}
          onPoint={(index) => {
            if (isOpen) point(rows[index].option.value);
          }}
          onChoose={choose}
          onGone={gone}
        />
      )}
    </div>
  );
}
