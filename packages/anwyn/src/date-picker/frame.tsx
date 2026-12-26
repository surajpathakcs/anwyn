import { useState, type ReactElement, type ReactNode, type RefObject } from "react";
import { cx } from "../internal/cx";
import { Popover } from "./popover";
import { pressRing } from "./press-ring";
import type { DateLabels, DatePickerProps } from "./types";
import type { usePopover } from "./use-picker";

interface FrameProps {
  id: string;
  root: Omit<DatePickerProps, "value" | "defaultValue" | "onValueChange">;
  labels: DateLabels;
  anchor: RefObject<HTMLDivElement | null>;
  opener: RefObject<HTMLButtonElement | null>;
  pop: Omit<ReturnType<typeof usePopover>, "anchor" | "opener">;
  /** The typed fields. */
  fields: ReactNode;
  calendar: ReactNode;
  /** What is wrong, "" if nothing. */
  message: string;
  /** A title above, for a field of two parts. */
  title?: string;
}

const OURS = [
  "label",
  "name",
  "required",
  "disabled",
  "error",
  "min",
  "max",
  "isUnavailable",
  "locale",
  "weekStart",
  "noteOf",
  "labels",
  "defaultMonth",
  "theme",
  "className",
] as const;

/** The field, its button, its message and its calendar. */
export function Frame(props: FrameProps): ReactElement {
  const { id, root, labels, anchor, opener, pop, fields, calendar, message, title } = props;
  const attributes: Partial<FrameProps["root"]> = { ...root };
  for (const name of OURS) Reflect.deleteProperty(attributes, name);
  // The last message stays written while it folds away.
  const [said, setSaid] = useState(message);
  if (message && message !== said) setSaid(message);
  const label = `${labels.open}: ${root.label}`;

  return (
    <div
      {...attributes}
      {...pressRing}
      className={cx("anwyn-date", "anwyn-date-picker", root.className)}
      data-anwyn-theme={root.theme ?? "auto"}
    >
      {title === undefined ? null : (
        <span className="anwyn-date-legend" id={`${id}-legend`}>
          {title}
        </span>
      )}
      <div
        ref={anchor}
        className="anwyn-date-field"
        role={title === undefined ? undefined : "group"}
        aria-labelledby={title === undefined ? undefined : `${id}-legend`}
        data-anwyn-invalid={message ? "" : undefined}
        data-anwyn-disabled={root.disabled ? "" : undefined}
      >
        {fields}
        <button
          ref={opener}
          type="button"
          className="anwyn-date-open"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={pop.isOpen}
          aria-controls={pop.phase === "closed" ? undefined : `${id}-pop`}
          disabled={root.disabled}
          onClick={() => {
            if (pop.isOpen) pop.close(false);
            else pop.open();
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <rect x="3" y="4.5" width="14" height="12.5" rx="3" />
            <path d="M3 8.5h14M7 2.75v3M13 2.75v3" />
          </svg>
        </button>
      </div>
      <div aria-live="polite">
        <div className="anwyn-date-error" data-anwyn-open={message ? "" : undefined}>
          <div id={`${id}-error`}>{said}</div>
        </div>
      </div>
      {pop.phase === "closed" ? null : (
        <Popover
          id={`${id}-pop`}
          label={label}
          closeLabel={labels.close}
          anchor={anchor}
          opener={opener}
          leaving={pop.phase === "leaving"}
          typing={pop.typing}
          onClose={pop.close}
          onGone={pop.gone}
        >
          {calendar}
        </Popover>
      )}
    </div>
  );
}
