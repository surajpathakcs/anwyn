import Image from "next/image";
import { Stack } from "anwyn/stack";
import "anwyn/stack.css";
import { projects } from "./content";
import { SectionTitle } from "./section-title";

export function Work() {
  return (
    <section id="work" className="scroll-mt-20 px-5 pt-28 sm:px-10 sm:pt-44">
      <SectionTitle>Websites that answer the question and get out of the way.</SectionTitle>
      <Stack as="ul" top="5.5rem" className="mt-12 [--anwyn-stack-ground:var(--card)] sm:mt-16">
        {projects.map((project) => (
          <article key={project.name} className="grid md:grid-cols-[2fr_3fr]">
            <div className="flex flex-col justify-between gap-8 p-6 sm:p-10">
              <div>
                <h3 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl">{project.name}</h3>
                <p className="mt-2 text-(--accent)">{project.kind}</p>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-(--quiet)">{project.story}</p>
              </div>
              <p className="text-sm text-(--quiet)">{project.year}</p>
            </div>
            <div className="relative order-first aspect-4/3 md:order-none md:aspect-auto md:min-h-[34rem]">
              <Image
                src={project.src}
                alt={project.alt}
                fill
                sizes="(min-width: 768px) 60vw, 100vw"
                className="object-cover"
              />
            </div>
          </article>
        ))}
      </Stack>
    </section>
  );
}
