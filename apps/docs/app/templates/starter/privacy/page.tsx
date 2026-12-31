import type { Metadata } from "next";
import { product } from "@/account/base";
import { helpEmail } from "@/starter/base";
import { Site } from "@/starter/site";

export const metadata: Metadata = { title: { absolute: `Privacy · ${product.name}` } };

// Somewhere to start from, and true of what comes in the box. It is not legal advice: make it true of what you add.
const parts = [
  {
    title: "What we keep",
    text: "Your name and email address, your company’s name, who is in your team, where you’re signed in, and the invoices you write. If you pay by card, our payment service keeps the card. We see its last four digits.",
  },
  {
    title: "What we use it for",
    text: "To run the service: to sign you in, to send your invoices and reminders, and to take payment. We don’t sell it.",
  },
  {
    title: "Cookies",
    text: "One keeps you signed in. Others are only set if you say yes, and you can change your mind from the foot of any page.",
  },
  {
    title: "When you leave",
    text: "You can delete your account from your profile whenever you like.",
  },
];

export default function PrivacyPage() {
  return (
    <Site>
      <article className="mx-auto max-w-2xl px-5 py-20 sm:px-8 sm:py-28">
        <h1 className="text-4xl leading-[1.02] font-medium tracking-[-0.04em] sm:text-6xl">Privacy</h1>
        {parts.map(({ title, text }) => (
          <section key={title} className="mt-12">
            <h2 className="text-xl font-medium tracking-[-0.015em]">{title}</h2>
            <p className="mt-3 leading-relaxed text-pretty text-muted-foreground">{text}</p>
          </section>
        ))}
        <p className="mt-12 leading-relaxed text-muted-foreground">
          Ask us anything about it at{" "}
          <a href={`mailto:${helpEmail}`} className="text-foreground underline decoration-border underline-offset-4">
            {helpEmail}
          </a>
          .
        </p>
      </article>
    </Site>
  );
}
