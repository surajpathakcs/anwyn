import Image from "next/image";
import { Lightbox } from "anwyn/lightbox";
import { Timeline } from "anwyn/timeline";
import "anwyn/lightbox.css";
import "anwyn/timeline.css";
import { history, notes, photographs, terms, work } from "./content";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground";

export function Work() {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2">
      {work.map((project, i) => (
        <li key={project.name} className={i === 0 ? "sm:col-span-2" : ""}>
          <a href={project.href} className={`group block rounded-2xl ${focus}`}>
            <span
              className={`relative block overflow-hidden rounded-2xl ${i === 0 ? "aspect-4/3 sm:aspect-2/1" : "aspect-4/3"}`}
            >
              <Image
                src={project.src}
                alt={project.alt}
                fill
                sizes={i === 0 ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 640px) 32vw, 100vw"}
                className="object-cover transition-[scale] duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.025] motion-reduce:transition-none"
              />
            </span>
            <span className="mt-4 flex items-baseline justify-between gap-6">
              <span className="font-medium decoration-border underline-offset-4 group-hover:underline">
                {project.name}
              </span>
              <span className="text-sm text-muted-foreground tabular-nums">{project.year}</span>
            </span>
            <span className="mt-1.5 block max-w-xl leading-7 text-pretty text-muted-foreground">{project.text}</span>
            <span className="mt-2 block">{project.result}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function History() {
  return <Timeline label="Where I've been" items={history} />;
}

export function Terms() {
  return (
    <ul className="border-t border-border">
      {terms.map((offer) => (
        <li key={offer.name} className="grid gap-x-10 gap-y-2 border-b border-border py-7 sm:grid-cols-[1fr_auto]">
          <h3 className="text-xl font-medium tracking-[-0.02em]">{offer.name}</h3>
          <p className="text-xl tracking-[-0.02em] tabular-nums sm:text-right">{offer.price}</p>
          <p className="max-w-lg leading-7 text-pretty text-muted-foreground">{offer.text}</p>
          <p className="text-muted-foreground sm:text-right">{offer.time}</p>
        </li>
      ))}
    </ul>
  );
}

export function Notes() {
  return (
    <ul>
      {notes.map((note) => (
        <li key={note.href}>
          <a
            href={note.href}
            className={`group flex flex-wrap items-baseline justify-between gap-x-8 rounded-sm py-3 ${focus}`}
          >
            <span className="text-xl tracking-[-0.02em] decoration-border underline-offset-4 group-hover:underline">
              {note.title}
            </span>
            <span className="text-sm text-muted-foreground">{note.when}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Photographs() {
  return <Lightbox photos={photographs} columns={3} />;
}
