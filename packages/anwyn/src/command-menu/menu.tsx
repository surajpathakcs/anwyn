import { useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useHighlight } from "../internal/highlight";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Results } from "./results";
import { search } from "./search";
import type { Command, CommandMenuProps } from "./types";
import { useFit } from "./use-fit";
import { useModal } from "./use-modal";

interface MenuProps extends Omit<CommandMenuProps, "onOpenChange" | "shortcut"> {
  lastPress: () => HTMLElement | null;
  onClose: () => void;
  /** Called when it has finished leaving. */
  onGone: () => void;
}

/** The menu itself, from the moment it opens until it has left. */
export function Menu({
  commands,
  open,
  lastPress,
  onClose,
  onGone,
  placeholder = "What are you looking for?",
  empty = "Nothing like that here.",
  theme = "auto",
  className,
  ref,
  ...rest
}: MenuProps): ReactElement {
  const id = useDomId("anwyn-command");
  const dialog = useRef<HTMLDialogElement>(null);
  const merged = useMergedRefs(dialog, ref);
  const list = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);

  const groups = useMemo(() => search(commands, typed), [commands, typed]);
  const found = groups.flatMap((group) => group.found.map(({ command }) => command));
  // What was chosen may no longer be there, and then it's the first again.
  const at = Math.max(
    0,
    found.findIndex((command) => command.id === chosen),
  );
  const active = found.at(at);
  const rowId = (command: Command): string => `${id}-row-${command.id}`;

  useModal(dialog, { open, lastPress, onGone });
  useFit(list, typed);
  useHighlight(list, active && rowId(active), typed);

  const select = (command: Command): void => {
    onClose();
    command.onSelect();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.nativeEvent.isComposing || !active) return; // Enter ends a word in some languages
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) setChosen(found[(at + step + found.length) % found.length].id);
    else if (event.key === "Enter") select(active);
    else return;
    event.preventDefault();
  };

  return (
    <dialog
      {...rest}
      ref={merged}
      className={cx("anwyn-command", className)}
      data-anwyn-theme={theme}
      data-leaving={!open || undefined}
      aria-label={placeholder}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose(); // only the backdrop is the dialog itself
      }}
      onCancel={(event) => {
        event.preventDefault(); // so it leaves, instead of vanishing
        onClose();
      }}
      onClose={(event) => {
        // The browser closed it by itself, as it does for a second Escape. It says so late: if it's open again by then,
        // as when StrictMode mounts it twice, that's old news.
        if (!open || event.currentTarget.open) return;
        onClose();
        onGone();
      }}
    >
      <div className="anwyn-command-panel">
        <div className="anwyn-command-field">
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <circle cx="10.75" cy="10.75" r="6.25" />
            <path d="m15.5 15.5 4.25 4.25" />
          </svg>
          <input
            type="text"
            role="combobox"
            aria-label={placeholder}
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={active && rowId(active)}
            aria-autocomplete="list"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={placeholder}
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
              setChosen(null); // the best match, not wherever the highlight was
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <Results
          ref={list}
          id={id}
          label={placeholder}
          groups={groups}
          active={active}
          rowId={rowId}
          empty={empty}
          onPoint={(command) => setChosen(command.id)}
          onSelect={select}
        />
        <p role="status" style={srOnly}>
          {typed ? found.length : null}
        </p>
      </div>
    </dialog>
  );
}
