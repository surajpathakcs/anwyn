"use server";

import { createHash } from "node:crypto";
import { booking, locale, money, rooms } from "./stay";

export type Answer =
  | { state: "sent" }
  | { state: "wrong"; errors: Record<string, string> }
  /** No key yet, so there was nowhere to send it. */
  | { state: "unconnected" };

const DAY = 86_400_000;

/** A day such as "2027-05-13" as a time, or NaN if there's no such day. */
function timeOf(day: string): number {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day) ? time : NaN;
}

/**
 * Runs on your server. Checks a request for a stay, then emails it to you with Resend (https://resend.com).
 * Answering the email writes back to the guest. To save it to a database instead, or as well, replace `deliver`.
 *
 * It needs, in .env.local and wherever you host it:
 *   RESEND_API_KEY   your key
 *   STAY_EMAIL_TO    where requests go
 *   STAY_EMAIL_FROM  an address on a domain you've verified there. Without it, only your own Resend address gets mail.
 */
export async function requestStay(form: FormData): Promise<Answer> {
  // Anyone can call this without the form, so nothing in it is trusted. Prices come from here, not from them.
  const read = (name: string, most: number): string => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim().slice(0, most) : "";
  };
  if (read("website", 10)) return { state: "sent" }; // a field people can't see: only a robot fills it in

  const errors: Record<string, string> = {};
  const room = rooms.find(({ id }) => id === read("room", 50));
  const [from, to] = [read("stay.from", 10), read("stay.to", 10)];
  const nights = (timeOf(to) - timeOf(from)) / DAY;
  const [name, email, message] = [read("name", 100), read("email", 200), read("message", 2000)];
  if (!room) errors.room = "Please choose a room";
  if (Number.isNaN(nights)) errors["stay.from"] = "Please choose when you arrive and leave";
  else if (timeOf(from) < Date.now() - 2 * DAY) errors["stay.from"] = "That day has gone";
  else if (nights < booking.minNights) errors["stay.from"] = `Please stay at least ${booking.minNights} nights`;
  if (!name) errors.name = "Please tell us your name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Please check your email address";
  if (!room || Object.keys(errors).length > 0) return { state: "wrong", errors };

  const total = new Intl.NumberFormat(locale, money).format(nights * room.price);
  return deliver({
    replyTo: email,
    subject: `${room.name}, ${from} to ${to}`,
    text: `${name} would like ${room.name} from ${from} to ${to}: ${nights} nights, ${total}.\n\n${message || "No message."}\n\n${email}`,
  });
}

async function deliver(mail: { replyTo: string; subject: string; text: string }): Promise<Answer> {
  const { RESEND_API_KEY: key, STAY_EMAIL_TO: to, STAY_EMAIL_FROM: from } = process.env;
  if (!key || !to) {
    console.warn("A stay was requested, but nothing was sent: set RESEND_API_KEY and STAY_EMAIL_TO.");
    return { state: "unconnected" };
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
      // The same request sent twice, after a lost connection say, is one email.
      "Idempotency-Key": createHash("sha256").update(body).digest("hex"),
    },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(`Resend answered ${answer.status}: ${await answer.text()}`);
  return { state: "sent" };
}
