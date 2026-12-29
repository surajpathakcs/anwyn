import { createHash } from "node:crypto";
import type { Answer } from "@/sections/answer";

/**
 * Emails you what a form was sent, with Resend (https://resend.com). Only call it on the server.
 *
 * It needs, in .env.local and wherever you host the site:
 *   RESEND_API_KEY  your key
 *   EMAIL_TO        where the emails go
 *   EMAIL_FROM      an address on a domain you've verified there. Without it, only your own Resend address gets mail.
 */
export async function sendEmail(mail: { replyTo?: string; subject: string; text: string }): Promise<Answer | void> {
  const { RESEND_API_KEY: key, EMAIL_TO: to, EMAIL_FROM: from } = process.env;
  if (!key || !to) {
    console.warn(`Not sent: "${mail.subject}". Set RESEND_API_KEY and EMAIL_TO.`);
    return { message: "This form isn't connected yet, so nothing was sent." };
  }
  const body = JSON.stringify({
    from: from || "onboarding@resend.dev",
    to: [to],
    reply_to: mail.replyTo,
    subject: mail.subject,
    text: mail.text,
  });
  const answer = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // The same form sent twice, after a lost connection say, is one email.
      "Idempotency-Key": createHash("sha256").update(body).digest("hex"),
    },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(`Resend answered ${answer.status}: ${await answer.text()}`);
}

/** Anyone can call a server function with anything, so what comes in is read as text, and only so much of it. */
export const textOf = (value: unknown, most: number): string =>
  typeof value === "string" ? value.trim().slice(0, most) : "";

export const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
