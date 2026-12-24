"use client";

import { useState } from "react";
import { PhoneField } from "anwyn/phone-field";
import "anwyn/phone-field.css";

/** The examples in the data of Google's libphonenumber. */
const EXAMPLES = ["07400 123456", "+47 40 61 23 45", "001 (201) 555-0123"];

export function PhoneFieldDemo() {
  const [value, setValue] = useState("");
  const [about, setAbout] = useState({ country: "GB", complete: false });
  const [copied, setCopied] = useState("");
  return (
    <form
      className="border-rule mx-auto mt-12 grid max-w-md grid-cols-1 gap-5 rounded-3xl border p-[min(1.25rem,20px)] sm:p-7"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-foreground text-xl font-medium text-balance">In case the ferry is late</p>
      <PhoneField
        label="Your phone number"
        name="phone"
        country="GB"
        favourites={["GB", "IE", "NO"]}
        value={value}
        onValueChange={(next, facts) => {
          setValue(next);
          setAbout(facts);
        }}
        hint="We only ring on the day you arrive"
      />
      <div className="grid grid-cols-1 gap-2 text-sm">
        <p className="text-muted">Copy one of these, and paste it in:</p>
        <ul className="flex flex-wrap gap-2">
          {EXAMPLES.map((number) => (
            <li key={number}>
              <button
                type="button"
                className="border-rule text-foreground min-h-11 cursor-pointer rounded-full border px-3 tabular-nums"
                onClick={() => {
                  void navigator.clipboard.writeText(number).then(() => setCopied(number));
                }}
              >
                {number}
              </button>
            </li>
          ))}
        </ul>
        <p className="text-muted min-h-[1.5em]" aria-live="polite">
          {copied ? `${copied} is copied.` : ""}
        </p>
        <p className="text-muted">
          Sent as <span className="text-foreground break-words tabular-nums">{value || "nothing yet"}</span>
          {value ? (about.complete ? ", complete" : ", not complete yet") : ""}
        </p>
      </div>
    </form>
  );
}
