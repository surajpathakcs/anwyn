import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useFormValue } from "../internal/form-value";
import { prefersReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { Face, Sign } from "./face";
import { Field } from "./field";
import { firstOf, moveTo } from "./keys";
import { List } from "./list";
import { find, isTyping, type, type Typed } from "../internal/typeahead";
import type { SelectProps } from "./types";
import { usePointer } from "./use-pointer";

/** How long the highlight is off once a row is chosen, in milliseconds. */
const BLINK = 90;
const OPENING_KEYS = ["Enter", " ", "ArrowDown", "ArrowUp"];

/** A select that opens with the chosen row exactly over the button, so nothing moves under your eyes. */
export function Select({
  options,
  label,
  showLabel = false,
  value,
  defaultValue = "",
  onValueChange,
  placeholder = "Choose",
  name,
  required = false,
  disabled = false,
  theme = "auto",
  className,
  ref,
  form,
  onPointerDown,
  onMouseDown,
  onClick,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...rest
}: SelectProps): ReactElement {
  const id = useDomId("anwyn-select");
  const buttonId = rest.id ?? `${id}-button`;
  const button = useRef<HTMLButtonElement>(null);
  const merged = useMergedRefs(button, ref);
  const pop = useRef<HTMLDivElement>(null);
  const typed = useRef<Typed>({ text: "", time: 0 });
  const [own, setOwn] = useState(defaultValue);
  const [phase, setPhase] = useState<"closed" | "open" | "chosen" | "leaving">("closed");
  const [active, setActive] = useState(-1);
  const [missed, setMissed] = useState(false);

  const chosen = options.findIndex((option) => option.value === (value ?? own));
  const option = options.at(chosen);
  const isOpen = phase === "open";
  const isMissing = missed && chosen < 0;

  const put = (next: string): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const { ask, held } = useFormValue([chosen >= 0 && option ? option.value : ""], ([next]) => {
    if (options.some((one) => one.value === next && !one.disabled)) put(next);
  });

  const open = (): void => {
    setActive(chosen < 0 ? firstOf(options) : chosen);
    setPhase("open");
  };
  const leave = (): void => setPhase((now) => (now === "open" ? "leaving" : now));
  const change = (index: number): void => {
    const next = options.at(index);
    if (index < 0 || !next || next.disabled || index === chosen) return;
    ask([next.value]);
    put(next.value);
  };
  const choose = (index: number): void => {
    if (!isOpen || index < 0 || options[index].disabled) return;
    change(index);
    setActive(index);
    setPhase(prefersReducedMotion() ? "leaving" : "chosen");
  };
  const pointer = usePointer(button, pop, isOpen, { leave, release: choose });

  useEffect(() => {
    if (phase !== "chosen") return;
    const timer = setTimeout(() => setPhase("leaving"), BLINK);
    return () => clearTimeout(timer);
  }, [phase]);

  const press = (event: KeyboardEvent<HTMLButtonElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const { key, timeStamp } = event;
    event.currentTarget.removeAttribute("data-anwyn-pointed");
    if (event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const isSpace = key === " " && !isTyping(typed.current, timeStamp);
    if (key.length === 1 && !isSpace) {
      typed.current = type(typed.current, key, timeStamp);
      const found = find(options, typed.current.text, isOpen ? active : chosen);
      if (found !== null) (isOpen ? setActive : change)(found);
    } else if (event.repeat && (isSpace || key === "Enter")) {
      // Held down since it opened or chose. Once is enough.
    } else if (!isOpen) {
      if (!OPENING_KEYS.includes(key)) return;
      open();
    } else if (isSpace || key === "Enter") {
      choose(active);
    } else if (key === "Escape") {
      event.stopPropagation(); // a dialog around it stays open
      leave();
    } else if (key === "Tab") {
      change(active);
      leave();
      return;
    } else {
      const to = moveTo(key, active, options);
      if (to === null) return;
      setActive(to);
    }
    event.preventDefault();
  };

  const face = (
    <button
      aria-label={label}
      {...rest}
      id={buttonId}
      ref={merged}
      type="button"
      role="combobox"
      className={cx("anwyn-select", className)}
      data-anwyn-theme={theme}
      disabled={disabled}
      form={form}
      aria-haspopup="listbox"
      aria-expanded={isOpen}
      aria-controls={isOpen ? `${id}-list` : undefined}
      aria-activedescendant={isOpen && active >= 0 ? `${id}-${active}` : undefined}
      aria-required={required || undefined}
      aria-invalid={isMissing ? true : rest["aria-invalid"]}
      data-anwyn-field={name}
      onPointerDown={both(onPointerDown, (event) => {
        if (event.button !== 0) return;
        pointer.onPress(event);
        event.currentTarget.setAttribute("data-anwyn-pointed", "");
        if (event.pointerType !== "mouse") return; // a finger may be about to scroll: wait for its click
        event.currentTarget.focus({ preventScroll: true });
        if (isOpen) leave();
        else open();
      })}
      onMouseDown={both(onMouseDown, (event) => event.preventDefault())} // or dragging to a row selects text
      onClick={both(onClick, (event) => {
        if (event.detail > 0 && pointer.wasMouse()) return;
        event.currentTarget.focus({ preventScroll: true });
        if (isOpen) leave();
        else open();
      })}
      onKeyDown={press}
      onKeyUp={both(onKeyUp, (event) => {
        if (event.key === " ") event.preventDefault(); // Firefox would click
      })}
      onBlur={both(onBlur, leave)}
    >
      {chosen >= 0 && option ? (
        <Face option={option} />
      ) : (
        <span className="anwyn-select-face" data-empty="">
          <span className="anwyn-select-label">{placeholder}</span>
        </span>
      )}
      <Sign d="m5 6 3-3 3 3M5 10l3 3 3-3" />
    </button>
  );

  return (
    <>
      {showLabel ? (
        <span className="anwyn-select-set" data-anwyn-theme={theme}>
          <label className="anwyn-select-name" htmlFor={buttonId}>
            {label}
          </label>
          {face}
        </span>
      ) : (
        face
      )}
      {name === undefined ? null : (
        <Field
          {...held}
          name={name}
          form={form}
          required={required}
          disabled={disabled}
          onMissing={() => {
            setMissed(true);
            button.current?.focus();
          }}
          onReset={() => {
            setOwn(defaultValue);
            setMissed(false);
          }}
        />
      )}
      {phase === "closed" ? null : (
        <List
          ref={pop}
          button={button}
          id={id}
          label={label}
          theme={theme}
          options={options}
          chosen={chosen}
          active={active}
          blinks={phase === "chosen"}
          leaving={phase === "leaving"}
          onPoint={(index) => {
            if (isOpen) setActive(index);
          }}
          onChoose={choose}
          onGone={() => setPhase("closed")}
        />
      )}
    </>
  );
}
