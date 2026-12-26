"use client";

import Image from "next/image";
import { Button } from "anwyn/button";
import { RadioCards } from "anwyn/choice";
import { Copy } from "anwyn/copy";
import "anwyn/button.css";
import "anwyn/choice.css";
import "anwyn/copy.css";
import { person, titles, visitors, type SectionId } from "./content";
import { History, Notes, Photographs, Terms, Work } from "./sections";
import { useVisitor } from "./use-visitor";

const sections: Record<SectionId, () => React.ReactNode> = {
  work: Work,
  history: History,
  terms: Terms,
  notes: Notes,
  photographs: Photographs,
};
/** Comes in softly, one part after another. */
const rise =
  "transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] starting:translate-y-5 starting:opacity-0 motion-reduce:transition-none";

/** The page asks who's visiting, and puts what they came for first. */
export function Visit() {
  const { visitor, choose } = useVisitor();
  const mail = `mailto:${person.email}?subject=${encodeURIComponent(visitor.action.subject)}`;
  return (
    <div className="mx-auto grid max-w-[88rem] gap-x-16 px-4 sm:px-8 lg:grid-cols-[21rem_minmax(0,1fr)] xl:gap-x-24">
      <header className="pt-4 sm:pt-8 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:pb-8">
        <div className="relative aspect-16/9 overflow-hidden rounded-2xl lg:aspect-auto lg:min-h-32 lg:flex-1">
          <Image
            src={person.photo.src}
            alt={person.photo.alt}
            fill
            priority
            sizes="(min-width: 1024px) 336px, 100vw"
            className="object-cover object-[70%_50%]"
          />
        </div>
        <h1 className="mt-7 text-3xl font-medium tracking-[-0.035em]">{person.name}</h1>
        <p className="mt-3 leading-7 text-pretty text-muted-foreground">{person.does}</p>
        <RadioCards
          className="mt-8"
          label="What brings you here?"
          columns={1}
          value={visitor.id}
          onValueChange={choose}
          options={visitors.map(({ id, words }) => ({ value: id, label: words }))}
        />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button href={mail}>{visitor.action.words}</Button>
          <Copy value={person.email}>Copy address</Copy>
        </div>
      </header>
      <main className="min-w-0 pt-16 pb-28 sm:pt-20 lg:pt-28">
        <p
          key={visitor.id}
          className={`max-w-[24ch] text-3xl leading-[1.15] font-medium tracking-[-0.035em] text-balance sm:text-5xl ${rise}`}
        >
          {visitor.line}
        </p>
        {visitor.order.map((id, i) => {
          const Section = sections[id];
          return (
            <section
              key={`${visitor.id}-${id}`}
              aria-labelledby={`title-${id}`}
              className={`pt-20 sm:pt-28 ${rise}`}
              style={{ transitionDelay: `${String(Math.min(i, 2) * 90 + 60)}ms` }}
            >
              <h2 id={`title-${id}`} className="mb-7 text-lg font-medium tracking-[-0.015em]">
                {titles[id]}
              </h2>
              <Section />
            </section>
          );
        })}
        <footer className="mt-28 border-t border-border pt-6 text-sm text-muted-foreground">
          {person.name}. {person.place}.
        </footer>
      </main>
    </div>
  );
}
