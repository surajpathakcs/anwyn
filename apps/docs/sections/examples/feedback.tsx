"use client";

import { Feedback, type FeedbackNote } from "@/sections/feedback";

// Yours: save it, post it to Slack, or use our email connector.
async function send(note: FeedbackNote) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  console.info("Would send:", note);
}

export default function Page() {
  return <Feedback onSend={send} />;
}
