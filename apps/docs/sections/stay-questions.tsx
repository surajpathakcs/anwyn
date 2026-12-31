import { Accordion } from "anwyn/accordion";
import "anwyn/accordion.css";
import { house, questions } from "./stay";

/** What people ask before they come, and the address for anything else. */
export function StayQuestions() {
  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <div>
          <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.04em] sm:text-6xl">Before you come</h2>
          <a
            href={`mailto:${house.email}`}
            className="mt-6 inline-block text-lg underline decoration-border underline-offset-6 transition-colors hover:decoration-current"
          >
            {house.email}
          </a>
        </div>
        <Accordion items={questions} defaultValue={["arrive"]} className="text-lg" />
      </div>
    </section>
  );
}
