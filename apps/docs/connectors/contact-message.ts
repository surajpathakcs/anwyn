"use server";

import type { Answer } from "@/sections/answer";
import type { ContactMessage } from "@/sections/contact";
import { isEmail, sendEmail, textOf } from "./resend";

/** Runs on your server: checks a message, then emails it to you. Answering the email writes to whoever sent it. */
export async function sendMessage(message: ContactMessage): Promise<Answer | void> {
  const [name, email] = [textOf(message.name, 100), textOf(message.email, 200)];
  const [need, text] = [textOf(message.need, 100), textOf(message.message, 5000)];

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Please tell me your name";
  if (!isEmail(email)) errors.email = "Please check your email address";
  if (!text) errors.message = "Please write a few words";
  if (Object.keys(errors).length > 0) return { errors };

  return sendEmail({
    replyTo: email,
    subject: `${name}: ${need || "a message"}`,
    text: `${text}\n\n${name}\n${email}`,
  });
}
