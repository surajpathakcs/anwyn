"use client";

import Image from "next/image";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { hero } from "./content";

export function Hero() {
  return (
    <section id="top" className="px-3 pt-3 sm:px-5">
      <div className="relative isolate flex min-h-[34rem] flex-col justify-end overflow-hidden rounded-3xl h-[calc(100svh-6rem)] max-h-[56rem] p-6 text-white sm:p-12">
        <Image src={hero.photo.src} alt={hero.photo.alt} fill preload sizes="100vw" className="-z-20 object-cover" />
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
