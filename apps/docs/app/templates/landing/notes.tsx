import { Marquee } from "anwyn/marquee";
import "anwyn/marquee.css";
import { notes } from "./content";

export function Notes() {
  return (
    <section id="notes" className="border-y border-(--line) py-20 sm:py-28">
      <h2 className="mb-12 px-5 text-center text-3xl font-medium tracking-[-0.035em] sm:text-4xl">{notes.title}</h2>
      <Marquee label={notes.title} speed={30} gap="1rem">
        {notes.items.map((note) => (
          <figure
            key={note.by}
            className="m-0 flex w-72 flex-col justify-between gap-6 self-stretch rounded-3xl bg-(--card) p-7 sm:w-96"
          >
            <blockquote className="m-0 text-xl leading-8 tracking-[-0.015em] whitespace-normal sm:text-2xl">
              “{note.words}”
            </blockquote>
            <figcaption className="text-(--quiet)">{note.by}</figcaption>
          </figure>
        ))}
      </Marquee>
    </section>
  );
}
