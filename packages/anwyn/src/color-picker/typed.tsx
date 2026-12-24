import { useRef, useState, type ComponentProps, type ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { browserReads } from "./browser-reads";
import { parse } from "./spelling";
import type { ColorPickerLabels } from "./types";
import type { ColourState } from "./use-colour";

type TypedProps = Omit<ComponentProps<"input">, "ref" | "value" | "defaultValue" | "onChange" | "onBlur" | "type"> & {
  state: ColourState;
  labels: ColorPickerLabels;
  /** The field of a form it stands for. */
  "data-anwyn-field"?: string;
  /** Whether it may be left empty, and what the form then says, or "" if that's fine. */
  empties?: { needed: string };
};

interface Draft {
  text: string;
  /** Whose turn it was. Once the colour comes from elsewhere, what was typed is over. */
  turn: number;
  /** What is wrong with it, or "". */
  problem: string;
  /** Whether that has been pointed out. */
  missed: boolean;
}

/** The colour in letters and figures. Read as it's typed. What can't be read stays, and holds up the form. */
export function Typed({ state, labels, empties, onKeyDown, ...rest }: TypedProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const [kept, setDraft] = useState<Draft | null>(null);
  const [misses, setMisses] = useState(0);
  useNudge(input, misses ? String(misses) : null);
  const draft = kept?.turn === state.turn ? kept : null;
  const needed = empties?.needed ?? "";
  const problem = draft ? draft.problem : state.text === "" ? needed : "";

  const type = (field: HTMLInputElement): void => {
    const text = field.value.trim();
    const colour = parse(text) ?? browserReads(text);
    const reads = colour !== null || (text === "" && empties !== undefined);
    const wrong = text === "" ? (empties ? needed : labels.required) : reads ? "" : labels.unread;
    field.setCustomValidity(wrong); // before the form hears of this
    setDraft({ text: field.value, turn: state.turn, problem: wrong, missed: false });
    if (reads) state.type(colour);
  };
  const settle = (again: boolean): void => {
    if (!draft) return;
    if (!draft.problem || (draft.text.trim() === "" && empties)) {
      setDraft(null);
      state.commit();
    } else if (again || !draft.missed) {
      setDraft({ ...draft, missed: true });
      setMisses((n) => n + 1);
    }
  };

  return (
    <>
      <input
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        // In a form it's the form that says so, with its words beneath.
        aria-invalid={draft?.missed && rest["data-anwyn-field"] === undefined ? true : undefined}
        {...rest}
        // On every render, so a form always finds it judged by what it holds now.
        ref={(field) => {
          input.current = field;
          field?.setCustomValidity(problem);
        }}
        type="text"
        dir="ltr"
        value={draft?.text ?? state.text}
        data-anwyn-unread={draft?.missed ? "" : undefined}
        onChange={(event) => type(event.currentTarget)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing) return;
          if (event.key === "Enter") settle(true);
          if (event.key !== "Escape" || !draft) return;
          // Back to what it was before the typing. A dialog around it stays.
          event.preventDefault();
          event.stopPropagation();
          setDraft(null);
          state.undo();
        }}
        onBlur={() => settle(false)}
      />
      <span role="status" style={srOnly}>
        {draft?.missed ? draft.problem : ""}
      </span>
    </>
  );
}
