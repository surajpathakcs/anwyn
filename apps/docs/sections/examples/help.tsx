"use client";

import { Help, type HelpTurn } from "@/sections/help";

// Stands in for a model. Leave `ask` out, and Help calls /api/help instead.
async function* ask(turns: HelpTurn[], signal: AbortSignal) {
  const answer = /account/i.test(turns.at(-1)?.content ?? "")
    ? "Yes, and it’s free. Go to **Settings**, then **People**, and invite them as an accountant. They can see everything and change nothing."
    : "Open **Settings**, then **Reminders**. There you can:\n\n- rewrite any of the three reminders\n- choose how many days apart they go\n- switch them off for one client\n\nThe next ones are written more like yours.";
  await new Promise((resolve) => setTimeout(resolve, 900));
  for (const word of answer.split(/(?<= )/)) {
    if (signal.aborted) return;
    yield word;
    await new Promise((resolve) => setTimeout(resolve, 45));
  }
}

export default function Page() {
  return <Help ask={ask} />;
}
