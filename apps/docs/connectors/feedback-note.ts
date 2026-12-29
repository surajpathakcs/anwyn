"use server";

import type { Answer } from "@/sections/answer";
import type { FeedbackNote } from "@/sections/feedback";
import { isEmail, sendEmail, textOf } from "./resend";

/** Runs on your server: checks a note, then emails it to you, with the page it was written on. */
export async function sendFeedback(note: FeedbackNote): Promise<Answer | void> {
  const [kind, message] = [textOf(note.kind, 40), textOf(note.message, 4000)];
  const [email, page] = [textOf(note.email, 200), textOf(note.page, 300)];

  const errors: Record<string, string> = {};
  if (!message) errors.message = "Please write a few words";
  if (email && !isEmail(email)) errors.email = "Please check your email address";
  if (Object.keys(errors).length > 0) return { errors };

  return sendEmail({
    replyTo: email || undefined,
    subject: `${kind || "Feedback"}: ${message.split("\n")[0].slice(0, 60)}`,
    text: `${message}\n\nPage: ${page || "not known"}\nFrom: ${email || "someone who left no address"}`,
  });
}
