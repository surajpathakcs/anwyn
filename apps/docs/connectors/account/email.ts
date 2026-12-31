import { after } from "next/server";

// Guessing these would send people's links and sign-ins to the wrong place, so a live site stops here instead. Next.js
// reads this file while it builds, when they needn't be there yet.
if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
  for (const name of ["BETTER_AUTH_URL", "BETTER_AUTH_SECRET"]) {
    if (!process.env[name]) throw new Error(`Set ${name}. The README says what to.`);
  }
}

/** Your site's address, for the links in emails. */
export const site = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export interface Email {
  to: string;
  subject: string;
  text: string;
}

/** Sends one email. Without a key it's written to the terminal, so you can try everything before choosing a service. */
export async function sendEmail({ to, subject, text }: Email): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") throw new Error("Set RESEND_API_KEY and EMAIL_FROM to send email");
    console.info(`\nEmail to ${to}\n${subject}\n${text}\n`);
    return;
  }
  const answer = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text }),
  });
  if (!answer.ok) throw new Error(`The email wasn't sent: ${String(answer.status)}`);
}

/**
 * Sends one once the page has its answer. Where only some addresses get an email, waiting for it would show which. It's
 * for news too: a change that's made stays made if the email fails.
 */
export function sendLater(email: Email): void {
  after(() => sendEmail(email).catch((error: unknown) => console.error(error)));
}
