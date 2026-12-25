"use server";

import type { Answer } from "@/sections/answer";
import { booking, locale, money, rooms } from "@/sections/stay";
import type { StayRequest } from "@/sections/stay-booking";
import { isEmail, sendEmail, textOf } from "./resend";

const DAY = 86_400_000;

/** A day such as "2027-05-13" as a time, or NaN if there's no such day. */
function timeOf(day: string): number {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day) ? time : NaN;
}

/** Runs on your server: checks a request for a stay, then emails it to you. Answering the email writes to the guest. */
export async function requestStay(request: StayRequest): Promise<Answer | void> {
  const [from, to] = [textOf(request.from, 10), textOf(request.to, 10)];
  const [name, email, message] = [textOf(request.name, 100), textOf(request.email, 200), textOf(request.message, 2000)];
  const room = rooms.find(({ id }) => id === request.room); // the price is ours, not theirs
  const nights = (timeOf(to) - timeOf(from)) / DAY;

  const errors: Record<string, string> = {};
  if (!room) errors.room = "Please choose a room";
  if (Number.isNaN(nights)) errors.from = "Please choose when you arrive and leave";
  else if (timeOf(from) < Date.now() - 2 * DAY) errors.from = "That day has gone";
  else if (nights < booking.minNights) errors.from = `Please stay at least ${booking.minNights} nights`;
  if (!name) errors.name = "Please tell us your name";
  if (!isEmail(email)) errors.email = "Please check your email address";
  if (!room || Object.keys(errors).length > 0) return { errors };

  const total = new Intl.NumberFormat(locale, money).format(nights * room.price);
  return sendEmail({
    replyTo: email,
    subject: `${room.name}, ${from} to ${to}`,
    text: `${name} would like ${room.name} from ${from} to ${to}: ${nights} nights, ${total}.\n\n${message || "No message."}\n\n${email}`,
  });
}
