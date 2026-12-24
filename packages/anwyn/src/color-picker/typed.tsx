import { useRef, useState, type ComponentProps, type ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { browserReads } from "./browser-reads";
import { parse } from "./spelling";
import type { ColorPickerLabels } from "./types";
import type { ColourState } from "./use-colour";

type TypedProps = Omit<ComponentProps<"input">, "ref" | "value" | "defaultValue" | "onChange" | "type"> & {
  state: ColourState;
  labels: ColorPickerLabels;
  /** Whether it may be left empty, and what the form then says, or "" if that's fine. */
  empties?: { needed: string };
};

/** The colour in letters and figures. Read on Enter and on leaving; what can't be read goes back with a nudge. */
export function Typed({ state, labels, empties, ...rest }: TypedProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  useNudge(input, misses ? String(misses) : null);
  const needed = empties?.needed ?? "";

  const judge = (field: HTMLInputElement | null): void => {
    field?.setCustomValidity(field.value.trim() ? "" : needed);
  };
  const read = (): void => {
    if (draft === null) return;
    setDraft(null);
    const text = draft.trim();
    if (text === state.text) return;
    const colour = parse(text) ?? browserReads(text);
    if (colour) state.choose(colour);
    else if (text === "" && empties) state.choose(null);
    else {
      setMisses((n) => n + 1);
      return;
    }
    setMisses(0);
  };

  return (
    <>
      <input
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        {...rest}
        // On every render, so a form always finds it judged by what it holds now.
        ref={(field) => {
          input.current = field;
          judge(field);
        }}
        type="text"
        dir="ltr"
        value={draft ?? state.text}
        onChange={(event) => {
          judge(event.currentTarget);
          setDraft(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) read();
          if (event.key !== "Escape" || draft === null) return;
          // Only what was typed goes. A dialog around it stays.
          event.preventDefault();
          event.stopPropagation();
          setDraft(null);
        }}
        onBlur={read}
      />
      <span role="status" style={srOnly}>
        {misses > 0 && draft === null ? labels.unread(state.text) : ""}
      </span>
    </>
  );
}
