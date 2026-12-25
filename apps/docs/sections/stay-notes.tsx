import { Marquee } from "anwyn/marquee";
import "anwyn/marquee.css";
import { notes } from "./stay";

/** What guests wrote, going slowly past. */
export function StayNotes() {
  return (
    <section className="bg-background py-20 text-foreground sm:py-28">
      <h2 className="mb-12 px-5 text-center text-3xl font-medium tracking-[-0.035em] sm:text-4xl">
        From the guest book
      </h2>
      <Marquee label="From the guest book" speed={30} gap="1rem">
        {notes.map(({ words, by }) => (
          <figure
            key={by}
            className="flex w-72 flex-col justify-between gap-8 self-stretch rounded-3xl bg-foreground/6 p-7 sm:w-96"
          >
            <blockquote className="text-xl leading-8 tracking-[-0.015em] whitespace-normal sm:text-2xl">
              {words}
            </blockquote>
            <figcaption className="text-muted-foreground">{by}</figcaption>
          </figure>
        ))}
      </Marquee>
    </section>
  );
}
