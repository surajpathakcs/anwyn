import type { ReactElement, ReactNode } from "react";

export const ring = "focus-visible:outline-2 focus-visible:outline-offset-2";
export const box = `rounded-full bg-foreground/[0.06] px-3.5 py-1.5 text-sm ${ring}`;

/** `id` names the control the label is for; a group of several is named by the label's own id instead. */
export function Row({
  id,
  labelId,
  label,
  value,
  stacks = false,
  children,
}: {
  id?: string;
  labelId?: string;
  label: string;
  value?: string;
  /** Puts a wide control under its label on a phone. */
  stacks?: boolean;
  children: ReactNode;
}): ReactElement {
  const Label = id === undefined ? "span" : "label";
  return (
    <div className={`flex min-h-11 items-center gap-4 ${stacks ? "max-sm:flex-wrap max-sm:gap-y-1 max-sm:pt-2" : ""}`}>
      <Label id={labelId} htmlFor={id} className="w-20 shrink-0 text-sm text-muted">
        {label}
      </Label>
      <div
        className={`flex min-w-0 flex-1 items-center justify-end gap-3 ${stacks ? "max-sm:basis-full max-sm:justify-start" : ""}`}
      >
        {children}
        {value === undefined ? null : (
          <span className="w-16 shrink-0 whitespace-nowrap text-right text-sm tabular-nums text-muted">{value}</span>
        )}
      </div>
    </div>
  );
}
