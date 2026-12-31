"use client";

import { useEffect, useRef, useState } from "react";
import { Chat, Composer, type ChatMessage } from "anwyn/chat";
import { Markdown } from "anwyn/markdown";
import "anwyn/chat.css";
import "anwyn/markdown.css";

const TABLE = `Two rooms are free from **12 to 15 June**:

| Room | Sleeps | A night | Three nights |
|:-----|-------:|--------:|-------------:|
| The Loft | 2 | £145 | **£435** |
| The Byre | 4 | £110 | **£330** |

The Loft is up a *steep* ladder, so with small children I'd take the Byre.

1. Pick your nights in the [calendar](/date-picker)
2. Add who's coming
   - dogs are welcome in the Byre
   - cots are free, just ask
3. We answer within the day`;

const CODE = `You can work it out with one query. Nights are counted, not days, so the end date is left out:

\`\`\`sql
select room, count(*) as nights
from stays
where day >= '2026-06-01'
  and day < '2026-07-01' -- June only
group by room
order by nights desc;
\`\`\`

Or in Python, from the same rows:

\`\`\`python
from collections import Counter

def nights(stays: list[dict]) -> Counter:
    return Counter(stay["room"] for stay in stays)
\`\`\`

> Both leave out rooms with no stays at all. Join \`rooms\` if you want those as zeroes.`;

type Said = Omit<ChatMessage, "content"> & { text: string };

const first: Said[] = [
  { id: "ask", from: "me", text: "What's free in the middle of June?" },
  { id: "answer", from: "them", text: TABLE },
];

export function MarkdownDemo() {
  const [said, setSaid] = useState(first);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const count = useRef(0);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const end = () => {
    window.clearInterval(timer.current);
    setBusy(false);
    setSaid((list) => list.map((m) => (m.status ? { ...m, status: undefined } : m)));
  };
  const send = (text: string) => {
    const n = ++count.current;
    const answer = /quer|sql|code|python|busiest/i.test(text) ? CODE : TABLE;
    setSaid((list) => [
      ...list,
      { id: `ask-${n}`, from: "me", text },
      { id: `answer-${n}`, from: "them", text: "", status: "waiting" },
    ]);
    setBusy(true);
    let at = 0;
    window.clearInterval(timer.current);
    // Stands in for a model: uneven pieces, cut anywhere.
    timer.current = window.setInterval(() => {
      at += 3 + Math.floor(Math.random() * 16);
      setSaid((list) =>
        list.map((m) => (m.id === `answer-${n}` ? { ...m, text: answer.slice(0, at), status: "streaming" } : m)),
      );
      if (at >= answer.length) end();
    }, 70);
  };

  return (
    <div className="mx-auto mt-12 flex w-full max-w-xl flex-col gap-3">
      <Chat
        label="Questions for the guest house"
        className="h-[31rem]!"
        messages={said.map(({ text, ...message }) => ({
          ...message,
          content: message.from === "me" ? text : <Markdown text={text} streaming={message.status !== undefined} />,
        }))}
      />
      <Composer
        label="Your question"
        placeholder="Ask about June"
        suggestions={["Which room is busiest? Show the query", "What's free in June?"]}
        busy={busy}
        onSend={send}
        onStop={end}
      />
    </div>
  );
}
