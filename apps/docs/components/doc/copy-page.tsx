"use client";

import { Copy } from "anwyn/copy";
import "anwyn/copy.css";

/** Copies the whole page as plain text, to paste to an AI agent. The text is only fetched when it's asked for. */
export function CopyPage({ slug }: { slug: string }) {
  return (
    <Copy
      className="text-xs"
      value={async () => {
        const answer = await fetch(`/${slug}.md`);
        if (!answer.ok) throw new Error(`/${slug}.md answered ${answer.status}`);
        return answer.text();
      }}
    >
      Copy for AI
    </Copy>
  );
}
