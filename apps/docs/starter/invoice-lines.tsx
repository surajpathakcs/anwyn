"use client";

import { useRef } from "react";
import { Button } from "anwyn/button";
import type { Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import "anwyn/button.css";
import "anwyn/input.css";
import type { InvoiceLine } from "./types";

/** A line as it's typed. The price stays text, so nothing is rewritten under the hands of whoever types it. */
export interface TypedLine {
  key: string;
  what: string;
  price: string;
}
let made = 0;
export const newLine = (): TypedLine => ({ key: `line-${String(++made)}`, what: "", price: "" });
export const linesOf = (lines: readonly InvoiceLine[]): TypedLine[] =>
  lines.map(({ what, amount }) => ({ ...newLine(), what, price: amount > 0 ? String(amount / 100) : "" }));

const MOST = 20;

interface InvoiceLinesProps {
  lines: TypedLine[];
  errors: Errors;
  onChange: (lines: TypedLine[]) => void;
}

/** What it's for and what it costs, on as many lines as it takes. */
export function InvoiceLines({ lines, errors, onChange }: InvoiceLinesProps) {
  const box = useRef<HTMLFieldSetElement>(null);
  const put = (key: string, change: Partial<TypedLine>): void =>
    onChange(lines.map((line) => (line.key === key ? { ...line, ...change } : line)));
  /** The line that had the focus is gone, or a new one wants it. */
  const goTo = (at: number): void => {
    requestAnimationFrame(() => box.current?.querySelector<HTMLInputElement>(`[name="what-${String(at)}"]`)?.focus());
  };

  return (
    <fieldset ref={box} className="grid min-w-0 gap-3">
      <legend className="sr-only">What it’s for</legend>
      {lines.map(({ key, what, price }, i) => (
        <div key={key} className="flex items-start gap-2">
          <Input
            className="min-w-0 flex-1"
            label={lines.length > 1 ? `What for, line ${String(i + 1)}` : "What it’s for"}
            name={`what-${String(i)}`}
            autoComplete="off"
            maxLength={200}
            value={what}
            onChange={(event) => put(key, { what: event.target.value })}
            error={errors[`what-${String(i)}`]}
          />
          <Input
            className="w-32 shrink-0"
            label="Price in £"
            name={`amount-${String(i)}`}
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
            value={price}
            onChange={(event) => put(key, { price: event.target.value })}
            error={errors[`amount-${String(i)}`]}
          />
          {lines.length > 1 ? (
            <button
              type="button"
              aria-label={`Remove line ${String(i + 1)}`}
              onClick={() => {
                onChange(lines.filter((line) => line.key !== key));
                goTo(Math.max(0, i - 1));
              }}
              className="grid h-14 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-muted-foreground transition-colors hover:text-foreground"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>
      ))}
      {lines.length < MOST ? (
        <Button
          variant="plain"
          className="-ms-3 justify-self-start"
          onClick={() => {
            onChange([...lines, newLine()]);
            goTo(lines.length);
          }}
        >
          Add a line
        </Button>
      ) : null}
    </fieldset>
  );
}
