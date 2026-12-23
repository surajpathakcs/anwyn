import { Accordion } from "anwyn/accordion";
import { Preview } from "anwyn/tooltip";
import "anwyn/accordion.css";
import "anwyn/tooltip.css";
import { about } from "./content";
import { SectionTitle } from "./section-title";

export function About() {
  const { link } = about;
  return (
    <section id="about" className="scroll-mt-20 px-5 pt-28 sm:px-10 sm:pt-44">
      <SectionTitle>{about.title}</SectionTitle>
      <div className="mt-12 grid gap-14 sm:mt-16 lg:grid-cols-2 lg:gap-20">
        <p className="max-w-xl text-2xl leading-normal tracking-[-0.015em] sm:text-3xl sm:leading-normal">
          {about.before}{" "}
          <Preview
            href={link.href}
            title={link.title}
            description={link.description}
            image={link.image}
            className="text-(--accent) underline decoration-1 underline-offset-4"
          >
            {link.words}
          </Preview>
          {about.after}
        </p>
        <Accordion items={about.questions} className="text-lg" />
      </div>
    </section>
  );
}
