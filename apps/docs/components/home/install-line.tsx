"use client";

import { useEffect, useRef, useState } from "react";

const command = "npm i anwyn";

/** The command, copied with a press anywhere on it. */
export function InstallLine() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(command);
        } catch {
          return; // The words are there to select.
        }
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1600);
      }}
      className="flex min-h-12 cursor-pointer items-center gap-6 rounded-(--anwyn-radius,100vmax) border border-edge px-6 font-mono text-[0.9375rem] transition-colors hover:border-foreground/30"
    >
      {command}
      <span aria-live="polite" className="w-14 text-right font-sans text-sm text-muted">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}
