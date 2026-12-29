"use client";

import { useState } from "react";
import { GettingStarted } from "@/sections/getting-started";

export default function Page() {
  // Yours: whether each is done comes from your own data.
  const [done, setDone] = useState(["account"]);
  const finish = async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    setDone((now) => [...now, id]);
  };

  return (
    <GettingStarted
      onHide={() => console.info("Would save that it’s hidden")}
      steps={[
        {
          id: "account",
          title: "Make your account",
          text: "You’re in. That was the longest part.",
          action: { label: "Open it", href: "/account" },
        },
        {
          id: "bank",
          title: "Connect your bank",
          text: "So we can tell when an invoice has been paid, and stop reminding people who have.",
          action: { label: "Connect it", onPress: () => finish("bank") },
        },
        {
          id: "invoice",
          title: "Send your first invoice",
          text: "Start with a client who pays on time. You can read it before it goes.",
          action: { label: "Write one", onPress: () => finish("invoice") },
        },
        {
          id: "reminder",
          title: "Read the reminder",
          text: "It goes out in your name, so make sure it sounds like you.",
          action: { label: "Read it", onPress: () => finish("reminder") },
        },
      ].map((step) => ({ ...step, isDone: done.includes(step.id) }))}
    />
  );
}
