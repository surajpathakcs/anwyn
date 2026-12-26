/** Sends one email. Without a key it's written to the terminal, so you can try everything before choosing a service. */
export async function sendEmail({ to, subject, text }: { to: string; subject: string; text: string }): Promise<void> {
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
