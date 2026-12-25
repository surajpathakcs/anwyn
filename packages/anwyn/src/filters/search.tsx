// The plain search box at the start of the row.
import { useRef, useState, type ReactElement } from "react";
import { Sign } from "./sign";

interface SearchProps {
  label: string;
  clearLabel: string;
  value: string;
  onType: (text: string) => void;
}

export function Search({ label, clearLabel, value, onType }: SearchProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  /** What's typed, while the focus is here: an app that's slow to take it mustn't take letters away. */
  const [typed, setTyped] = useState<{ text: string; sent: readonly string[]; was: string } | null>(null);
  if (typed && typed.was !== value) {
    const at = typed.sent.indexOf(value);
    // Something that was never typed comes from the app.
    setTyped(at < 0 ? null : { ...typed, was: value, sent: typed.sent.slice(at) });
  }
  const text = typed ? typed.text : value;
  const type = (next: string): void => {
    setTyped({ text: next, was: value, sent: [...(typed?.sent ?? []), next.trim() ? next : ""] });
    onType(next);
  };
  const clear = (): void => {
    type("");
    input.current?.focus();
  };
  return (
    <div className="anwyn-filters-search" role="search">
      <Sign is="look" />
      <input
        ref={input}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => type(event.currentTarget.value)}
        onBlur={() => setTyped(null)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || text === "" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          clear();
        }}
      />
      {text === "" ? null : (
        <button type="button" aria-label={clearLabel} onClick={clear}>
          <Sign is="cross" />
        </button>
      )}
    </div>
  );
}
