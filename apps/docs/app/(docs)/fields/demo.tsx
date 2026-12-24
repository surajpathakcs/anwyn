"use client";

import { NumberField, TextArea } from "anwyn/fields";
import "anwyn/fields.css";

export function FieldsDemo() {
  return (
    <form
      className="border-rule mx-auto mt-12 grid max-w-md gap-4 rounded-3xl border p-5 sm:p-7"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-foreground text-xl font-medium text-balance">Writing to the guest house</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label="Guests" name="guests" defaultValue={2} min={1} max={6} hint="Up to six" />
        <NumberField label="Nights" name="nights" defaultValue={3} min={1} max={28} />
      </div>
      <NumberField
        label="A deposit"
        name="deposit"
        defaultValue={60}
        min={0}
        max={1000}
        step={10}
        format={{ style: "currency", currency: "GBP" }}
        locale="en-GB"
      />
      <TextArea
        label="Anything we should know?"
        name="note"
        count
        maxLength={300}
        maxRows={8}
        hint="Late ferry, a dog, no eggs."
      />
    </form>
  );
}
