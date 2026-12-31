import { Accordion } from "anwyn/accordion";
import "anwyn/accordion.css";

const ourEmail = "help@example.com";

export interface Question {
  id: string;
  title: string;
  content: string;
}
const ours: Question[] = [
  {
    id: "late",
    title: "What if a client still doesn’t pay?",
    content: "After three reminders we stop and tell you. What happens next is your call, not a robot’s.",
  },
  {
    id: "words",
    title: "Can I change what the reminders say?",
    content: "Yes, every word. Change one and we’ll write the next ones more like it.",
  },
  {
    id: "fees",
    title: "Do you take a cut of my payments?",
    content: "Not of bank payments. Cards cost what the card company charges, 1.5% in most of Europe.",
  },
  {
    id: "leave",
    title: "What happens to my invoices if I leave?",
    content: "You download them all as PDFs and a spreadsheet, and we delete our copy after 30 days.",
  },
  {
    id: "accountant",
    title: "Can my accountant get in?",
    content: "Invite them for free. They can see everything and change nothing.",
  },
];

/** Common questions, with a person to ask if yours isn't there. */
export function Questions({ questions = ours, email = ourEmail }: { questions?: Question[]; email?: string }) {
  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <div>
          <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.035em] text-balance sm:text-5xl">
            Before you ask
          </h2>
          <p className="mt-5 max-w-xs leading-relaxed text-pretty text-muted-foreground">
            Not here? Write to{" "}
            <a
              href={`mailto:${email}`}
              className="text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
            >
              {email}
            </a>{" "}
            and a person will answer.
          </p>
        </div>
        <Accordion items={questions} defaultValue={questions.slice(0, 1).map(({ id }) => id)} className="text-lg" />
      </div>
    </section>
  );
}
