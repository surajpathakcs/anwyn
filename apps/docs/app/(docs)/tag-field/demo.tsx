"use client";

import { useState } from "react";
import { TagField } from "anwyn/tag-field";
import "anwyn/tag-field.css";

const LIST = "mairi@example.com, Calum Nicolson <calum@example.com>; una.example.com\nhana@example.com";
const HEARD = ["ailsa@example.com", "elif@example.com", "fiona@example.com", "jonas@example.com", "rory@example.com"];

/** Takes "Name <address>" too, as a mail app copies it. */
function address(text: string) {
  const mail = (/<([^>]+)>/.exec(text)?.[1] ?? text).trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? mail : { error: `${text} isn't an address.` };
}

export function TagFieldDemo() {
  const [copied, setCopied] = useState(false);
  return (
    <form
      className="border-rule mx-auto mt-12 grid max-w-md gap-5 rounded-3xl border p-5 sm:p-7"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-foreground text-xl font-medium text-balance">Tomorrow&apos;s breakfast list</p>
      <TagField
        label="Who gets it"
        name="to"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={["ingrid@example.com", "marek@example.com"]}
        suggestions={HEARD}
        check={address}
        hint="It goes out at nine tonight"
      />
      <div className="grid gap-2 text-sm">
        <p className="text-muted">Copy these from the guest book, and paste them in. One of them is wrong.</p>
        <button
          type="button"
          className="border-rule text-foreground min-h-11 cursor-pointer rounded-2xl border px-4 py-2 text-start wrap-anywhere whitespace-pre-line"
          onClick={() => {
            void navigator.clipboard.writeText(LIST).then(() => setCopied(true));
          }}
        >
          {LIST}
        </button>
        <p className="text-muted min-h-[1.5em]" aria-live="polite">
          {copied ? "Copied." : ""}
        </p>
      </div>
    </form>
  );
}
