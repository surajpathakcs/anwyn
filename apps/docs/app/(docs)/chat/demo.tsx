"use client";

import { useEffect, useRef, useState } from "react";
import { Chat, Composer, type ChatMessage } from "anwyn/chat";
import "anwyn/chat.css";

const answers: [RegExp, string][] = [
  [
    /ferr|boat|mallaig|uig/i,
    "The nearest ferry to us sails from Uig to Tarbert on Harris, about twenty minutes up the road. From the mainland you can also come over from Mallaig to Armadale, or simply drive across the Skye Bridge. In summer it is worth booking the car on early.",
  ],
  [
    /dog|pet/i,
    "Dogs are very welcome in the two ground floor rooms, the Byre and the Boat Room. We keep towels by the back door for wet ones. We only ask that they stay off the beds and out of the breakfast room.",
  ],
];
const otherwise =
  "I can tell you about ferries and about bringing a dog. For anything else, ring the house and Morag will answer.";

export function ChatDemo() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "hello", from: "them", content: "Hello from the guest house. What would you like to know before you come?" },
    { id: "late", from: "me", content: "We may not get in until ten. Is that too late?" },
    {
      id: "late-answer",
      from: "them",
      content:
        "Not at all. The porch light stays on and your key will be under the blue pot. There is soup on the stove if you are hungry.",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const count = useRef(0);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const update = (id: string, change: Partial<ChatMessage>) => {
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...change } : m)));
  };

  const send = (text: string) => {
    const n = ++count.current;
    const id = `answer-${n}`;
    const answer = answers.find(([about]) => about.test(text))?.[1] ?? otherwise;
    setMessages((list) => [
      ...list,
      { id: `ask-${n}`, from: "me", content: text },
      { id, from: "them", content: "", status: "waiting" },
    ]);
    setBusy(true);
    let at = 0;
    let wait = 8;
    window.clearInterval(timer.current);
    // Stands in for a server: a pause, then uneven pieces.
    timer.current = window.setInterval(() => {
      if (wait-- > 0) return;
      at += 4 + Math.floor(Math.random() * 18);
      wait = Math.floor(Math.random() * 3);
      const done = at >= answer.length;
      update(id, { content: answer.slice(0, at), status: done ? undefined : "streaming" });
      if (done) {
        window.clearInterval(timer.current);
        setBusy(false);
      }
    }, 90);
  };

  const stop = () => {
    window.clearInterval(timer.current);
    setBusy(false);
    setMessages((list) =>
      list.map((m) => (m.status ? { ...m, status: undefined, content: m.content === "" ? "Stopped." : m.content } : m)),
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <Chat label="Questions for the guest house" messages={messages} />
      <Composer
        label="Your question"
        placeholder="Ask about your stay"
        suggestions={["Which ferry do we take?", "Can we bring the dog?"]}
        busy={busy}
        onSend={send}
        onStop={stop}
      />
    </div>
  );
}
