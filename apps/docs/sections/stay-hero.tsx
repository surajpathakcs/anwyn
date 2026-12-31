import { Button } from "anwyn/button";
import "anwyn/button.css";
import { hero } from "./stay";

/** The place itself, as large as the window, and a way to the dates. */
export function StayHero() {
  return (
    <section className="bg-background p-3 sm:p-5">
      <div className="relative isolate flex min-h-[34rem] flex-col justify-end overflow-hidden rounded-3xl p-6 text-white sm:h-[calc(100svh-6rem)] sm:max-h-[56rem] sm:p-12">
        <img src={hero.photo.src} alt={hero.photo.alt} className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/30 to-transparent to-75%" />
        <h1 className="max-w-4xl text-5xl leading-[0.98] font-medium tracking-[-0.045em] text-balance sm:text-7xl lg:text-8xl">
          {hero.title}
        </h1>
        <div className="mt-6 flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-md text-lg leading-7 text-pretty text-white/90">{hero.text}</p>
          <Button href="#book" className="shrink-0 text-base">
            {hero.action}
          </Button>
        </div>
      </div>
    </section>
  );
}
