"use client";

import Image from "next/image";
import { Lightbox } from "anwyn/lightbox";
import "anwyn/lightbox.css";
import { photographs } from "./content";
import { SectionTitle } from "./section-title";

const gallery = photographs.map((photo) => ({ ...photo, caption: photo.title }));

export function Photos() {
  return (
    <section id="photographs" className="scroll-mt-20 px-5 pt-16 sm:px-10 sm:pt-28">
      <SectionTitle>Photographs, mostly taken early.</SectionTitle>
      {/* One across the top, two tall ones side by side, then two wide ones. */}
      <Lightbox photos={gallery} className="mt-12 grid grid-cols-2 gap-3 sm:mt-16 sm:gap-5">
        {(photo, index, open) => (
          <figure className={index === 0 ? "col-span-2" : index > 2 ? "col-span-2 md:col-span-1" : ""}>
            <button
              type="button"
              onClick={open}
              aria-haspopup="dialog"
              className={`relative block w-full cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--accent) ${
                index === 1 || index === 2 ? "aspect-9/11" : "aspect-3/2"
              }`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </button>
            <figcaption className="mt-2 text-sm text-(--quiet)">{photo.caption}</figcaption>
          </figure>
        )}
      </Lightbox>
    </section>
  );
}
