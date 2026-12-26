import { useEffect, useState, type ReactNode } from "react";
import { Chat } from "../../dist/chat.js";
import { Markdown } from "../../dist/markdown.js";

export const ANSWER = `## Two rooms are free

The **Loft** and the *Byre*, see [the rooms](https://example.com/rooms).

1. Pick your nights
   - at least two
2. Send the form

| Room | Sleeps | A night in the summer | Breakfast |
|:-----|-------:|----------------------:|:----------|
| Loft | 2 | £145 | included in the price |
| Byre | 4 | £110 | included in the price |

\`\`\`ts
const nights = 3; // or more, for a better price than the one that is on the page
\`\`\`

![A map](https://evil.example/?said=secret)

That's **all**.`;

/** An answer that arrives in uneven pieces, in a conversation or by itself. */
export function Stage({
  inChat = false,
  every = 25,
  whole = false,
}: {
  inChat?: boolean;
  every?: number;
  whole?: boolean;
}): ReactNode {
  const [at, setAt] = useState(whole ? ANSWER.length : 0);
  const streaming = at < ANSWER.length;
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setAt((n) => n + 1 + ((n * 7) % 23)), every);
    return () => clearTimeout(timer);
  }, [at, streaming, every]);
  const answer = <Markdown text={ANSWER.slice(0, at)} streaming={streaming} />;
  if (!inChat) return answer;
  return (
    <Chat
      label="Desk"
      style={{ height: 300 }}
      messages={[
        { id: "1", from: "me", content: "What's free?" },
        { id: "2", from: "them", content: answer, status: streaming ? "streaming" : undefined },
      ]}
    />
  );
}
