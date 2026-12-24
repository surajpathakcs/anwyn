"use client";

import { useState } from "react";
import { MaskedField } from "anwyn/masked-field";
import "anwyn/masked-field.css";

/** Whether MM/YY has a month that exists. */
const isMonth = (expiry: string) => Number(expiry.slice(0, 2)) >= 1 && Number(expiry.slice(0, 2)) <= 12;

/** A year of four digits as its last two: 12/2027 as 12/27. */
const shortYear = (text: string) => text.replace(/(\d)\D*20(\d\d)\s*$/, "$1/$2");

export function MaskedFieldDemo() {
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="border-rule mx-auto mt-12 grid max-w-md gap-4 rounded-3xl border p-5 sm:p-7"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-foreground text-xl font-medium text-balance">Your stay, and the deposit</p>
      <MaskedField
        label="Booking reference"
        name="reference"
        mask="aa-9999"
        value={reference}
        onValueChange={(plain) => setReference(plain.toUpperCase())}
        hint="Two letters and four digits, from our email"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <MaskedField label="Sort code" name="sort" mask="99-99-99" hint="Six digits" />
        <MaskedField
          label="Expiry date"
          name="expiry"
          mask="99/99"
          guide="MM/YY"
          pad
          read={shortYear}
          autoComplete="cc-exp"
          hint="Month and year"
          error={error}
          onValueChange={(plain, { complete }) =>
            setError(complete && !isMonth(plain) ? "There are only twelve months." : null)
          }
        />
      </div>
    </form>
  );
}
