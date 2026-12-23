import { Accordion } from "anwyn/accordion";
import "anwyn/accordion.css";
import { questions } from "./content";

export function Questions() {
  return (
    <section
      id="questions"
      className="mx-auto grid max-w-6xl gap-10 px-5 py-28 sm:px-8 sm:py-40 lg:grid-cols-[2fr_3fr] lg:gap-20"
    >
      <h2 className="text-4xl font-medium tracking-[-0.04em] sm:text-6xl">{questions.title}</h2>
      <Accordion items={questions.items} />
    </section>
  );
}
