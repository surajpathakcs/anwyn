import Image from "next/image";
import { house } from "./content";

export function Footer() {
  return (
    <footer className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative h-64 overflow-hidden rounded-3xl sm:h-[28rem]">
        <Image
          src="/samples/p1015-wide.jpg"
          alt="A deep blue inlet between bare rock headlands"
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-col gap-4 px-2 pt-10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-3xl font-medium tracking-[-0.035em] sm:text-5xl">
          <a href={`mailto:${house.email}`}>{house.email}</a>
        </p>
        <p className="text-(--quiet)">
          {house.name}, {house.place}. An invented house, made as a template.
        </p>
      </div>
    </footer>
  );
}
