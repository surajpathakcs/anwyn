"use client";

import { useEffect, useRef, useState } from "react";
import { Chat, type ChatMessage } from "anwyn/chat";
import { Trace, type TraceStep } from "anwyn/trace";
import "anwyn/chat.css";
import "anwyn/trace.css";

const letter =
  "Dear Morag, we would love the Byre from Friday the 9th for two nights, with our old dog Fern. We take the late boat, so we'll be with you about ten.";
const reply = "It's booked: the Byre, Friday the 9th, two nights. Morag knows about Fern and the late boat.";

/** Stands in for an assistant: it looks, reads, writes, and asks before it books. */
export function TraceDemo() {
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [busy, setBusy] = useState(true);
  const [answer, setAnswer] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const decided = useRef<(allow: boolean) => void>(undefined);

  useEffect(() => {
    let live = true;
    const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
    const add = (step: TraceStep) => live && setSteps((list) => [...list, step]);
    const change = (id: string, to: Partial<TraceStep>) =>
      live && setSteps((list) => list.map((step) => (step.id === id ? { ...step, ...to } : step)));

    const play = async () => {
      await wait(900);
      add({
        id: "rooms",
        title: "Looking at the rooms",
        state: "running",
        input: { from: "Friday 9 January", nights: 2, guests: { adults: 2, dogs: 1 } },
        from: new Date(),
      });
      await wait(2200);
      change("rooms", { state: "done", to: new Date(), output: "The Byre is free, and takes dogs." });
      await wait(250);
      add({ id: "ferry", title: "Reading the ferry times", state: "running", from: new Date() });
      await wait(1900);
      change("ferry", { state: "done", to: new Date(), output: "The last boat from Uig is in at 21:40." });
      add({ id: "letter", title: "Writing to Morag", state: "running", from: new Date(), text: "" });
      for (let at = 0; at < letter.length && live; at += 5) {
        await wait(60);
        change("letter", { text: letter.slice(0, at + 5) });
      }
      change("letter", { state: "done", to: new Date(), text: letter });
      add({
        id: "book",
        title: "Book the Byre in your name",
        state: "asking",
        input: { room: "The Byre", nights: 2, price: "£240", pay: "on arrival" },
      });
      const allow = await new Promise<boolean>((resolve) => (decided.current = resolve));
      if (!live) return;
      const from = new Date();
      change("book", { state: "running", from });
      await wait(1300);
      change("book", {
        state: "done",
        to: new Date(),
        title: allow ? "Booked the Byre in your name" : "Left the booking to you",
      });
      if (live) setBusy(false);
      const said = allow ? reply : "I haven't booked anything. The letter to Morag is there if you want to send it.";
      for (let at = 0; at < said.length + 6 && live; at += 6) {
        await wait(60);
        if (live) setAnswer(said.slice(0, at + 6));
      }
    };
    void play();
    return () => {
      live = false;
    };
  }, [round]);

  const again = () => {
    setSteps([]);
    setBusy(true);
    setAnswer(null);
    setRound((n) => n + 1);
  };

  const messages: ChatMessage[] = [
    { id: "ask", from: "me", content: "Book us two nights on Skye from the 9th, somewhere that takes Fern." },
    {
      id: `trace-${round}`,
      from: "them",
      content: (
        <Trace
          steps={steps}
          busy={busy}
          label="What the assistant did"
          onDecide={(_, allow) =>
            new Promise((resolve) => setTimeout(resolve, 500)).then(() => decided.current?.(allow))
          }
        />
      ),
    },
  ];
  if (answer !== null)
    messages.push({
      id: `answer-${round}`,
      from: "them",
      content: answer,
      status: answer.endsWith(".") ? undefined : "streaming",
    });

  return (
    <div className="mt-12 rounded-3xl border border-rule p-5 sm:p-9 [&>*]:mx-auto [&>*]:max-w-md">
      <Chat label="Planning a stay" messages={messages} style={{ height: "27em" }} />
      <button
        type="button"
        onClick={again}
        className="mt-3 block min-h-11 w-full cursor-pointer text-start text-sm text-muted underline-offset-4 hover:underline"
      >
        Play it again
      </button>
    </div>
  );
}
