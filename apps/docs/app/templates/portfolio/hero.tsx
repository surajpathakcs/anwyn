import Image from "next/image";
import { hero } from "./content";

export function Hero() {
  return (
    <section className="px-5 pt-16 sm:px-10 sm:pt-28">
      <h1 className="max-w-[15ch] text-5xl leading-[0.98] font-medium tracking-[-0.045em] text-balance sm:text-7xl lg:text-8xl">
        {hero.title}
      </h1>
      <p className="mt-8 max-w-xl text-lg leading-relaxed text-(--quiet) sm:text-xl">{hero.lede}</p>
      <figure className="mt-14 sm:mt-20">
        <div className="relative aspect-4/5 overflow-hidden rounded-2xl sm:aspect-3/2">
          <Image src={hero.photo.src} alt={hero.photo.alt} fill preload sizes="100vw" className="object-cover" />
        </div>
        <figcaption className="mt-3 text-sm text-(--quiet)">{hero.photo.caption}</figcaption>
      </figure>
    </section>
  );
}
