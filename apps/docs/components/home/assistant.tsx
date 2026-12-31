"use client";

import { useEffect, useRef, useState } from "react";
import { Chat, Composer, type ChatMessage } from "anwyn/chat";
import "anwyn/chat.css";
import type { Mode } from "./server";

const question = "How was December?";
const reply = "Up 10% on November. Two clinics moved to the bigger plan, and nobody left.";
const pretend = "This one is only pretending. In your product, the answer streams in like this from your own server.";

const starts: Record<Mode, ChatMessage[]> = {
  working: [
    { id: "q", from: "me", content: question },
    { id: "a", from: "them", content: reply },
  ],
  slow: [
    { id: "q", from: "me", content: question },
    { id: "a", from: "them", content: "", status: "waiting" },
  ],
  down: [{ id: "q", from: "me", content: question, status: "failed" }],
  empty: [],
};

/** A conversation with the pretend server. */
export function Assistant({ mode }: { mode: Mode }) {
  const [messages, setMessages] = useState(starts[mode]);
  const [busy, setBusy] = useState(mode === "slow");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const count = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);

  const answer = (text: string): void => {
    const id = `a${String(++count.current)}`;
    let at = 0;
    setBusy(true);
    setMessages((was) => [...was, { id, from: "them", content: "", status: "waiting" }]);
    if (mode === "slow") return;
    timer.current = setInterval(() => {
      at += 6;
      const isDone = at >= text.length;
      setMessages((was) =>
        was.map((one) =>
          one.id === id ? { ...one, content: text.slice(0, at), status: isDone ? undefined : "streaming" } : one,
        ),
      );
      if (!isDone) return;
      clearInterval(timer.current);
      setBusy(false);
    }, 90);
  };

  const send = (content: string): void => {
    const isLost = mode === "down";
    const id = `q${String(++count.current)}`;
    setMessages((was) => [...was, { id, from: "me", content, status: isLost ? "failed" : undefined }]);
    if (!isLost) answer(content === question ? reply : pretend);
  };
  const retry = (id: string): void => {
    const again = messages.find((one) => one.id === id);
    if (!again || busy) return;
    setMessages((was) => was.map((one) => (one.id === id ? { ...one, status: undefined } : one)));
    answer(again.content === question ? reply : pretend);
  };
  const stop = (): void => {
    clearInterval(timer.current);
    setBusy(false);
    // One that hadn't begun has nothing to keep.
    setMessages((was) =>
      was.filter(({ status }) => status !== "waiting").map((one) => (one.status ? { ...one, status: undefined } : one)),
    );
  };

  return (
    <div className="flex h-72 flex-col gap-3">
      <Chat
        label="Questions about the month"
        messages={messages}
        onRetry={retry}
        empty={<p className="text-muted">Ask about your customers, your invoices or your month.</p>}
        className="min-h-0 flex-1"
      />
      <Composer
        label="Your question"
        placeholder="Ask anything"
        busy={busy}
        suggestions={messages.length === 0 ? [question] : undefined}
        onSend={send}
        onStop={stop}
      />
    </div>
  );
}
