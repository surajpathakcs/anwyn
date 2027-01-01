"use client";

import { useEffect, useRef, useState } from "react";
import { RollButton } from "anwyn/button";
import "anwyn/button.css";

const line = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const copy = (
  <svg {...line}>
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.500V4.500A1.500 1.500 0 0 1 4.500 3h9A1.500 1.500 0 0 1 15 4.500V5" />
  </svg>
);
const tick = (
  <svg {...line}>
    <path d="m5 12.500 4.500 4.500L19 7.500" />
  </svg>
);

/** The command as a button whose letters roll. The disc at its right end copies, and shows that it has. */
export function RollInstall() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <>
      <RollButton
        data-install=""
        theme="light"
        icon={copied ? tick : copy}
        className="font-mono text-lg [--anwyn-button-color:#1c1a17] [--anwyn-button-ink:#fbeee0]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText("npm i anwyn");
          } catch {
            return;
          }
          setCopied(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setCopied(false), 1600);
        }}
      >
        npm i anwyn
      </RollButton>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}
