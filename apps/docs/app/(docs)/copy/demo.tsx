"use client";

import { Copy } from "anwyn/copy";
import "anwyn/copy.css";

export function KeysDemo() {
  return (
    <figure className="mt-12 flex flex-col items-center gap-4 rounded-3xl border border-current/10 px-4 py-12">
      <Copy value="https://anwyn.surajpathak.com/copy" showValue />
      <Copy
        // Stands in for asking a server for it.
        value={() => new Promise<string>((done) => setTimeout(() => done("LOFT-2027"), 600))}
      >
        Copy the door code
      </Copy>
    </figure>
  );
}
