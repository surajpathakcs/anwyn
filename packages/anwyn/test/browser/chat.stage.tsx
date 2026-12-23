import { useState, type ReactNode } from "react";
import { Chat, Composer, type ChatMessage } from "../../dist/chat.js";

const start: ChatMessage[] = Array.from({ length: 12 }, (_, i) => ({
  id: String(i),
  from: "them",
  content: `Note ${String(i)} about the house.`,
}));

/** A short conversation window that already overflows. */
export function Stage(): ReactNode {
  const [messages, setMessages] = useState(start);
  return (
    <div style={{ width: 360, padding: 20 }}>
      <Chat label="Desk" messages={messages} style={{ height: 240 }} />
      <Composer
        label="Message"
        onSend={(text) => {
          setMessages((list) => [...list, { id: String(list.length), from: "me", content: text }]);
        }}
      />
    </div>
  );
}
