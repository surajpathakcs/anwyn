import Image from "next/image";
import { Stack } from "anwyn/stack";
import "anwyn/stack.css";
import { rooms } from "./content";

export function Rooms() {
  return (
    <section id="rooms" className="mx-auto max-w-6xl px-3 sm:px-8">
      <h2 className="mb-10 px-2 text-4xl font-medium tracking-[-0.04em] sm:px-0 sm:text-6xl">Three rooms</h2>
      <Stack top="5.5rem">
        {rooms.map((room) => (
          <article key={room.id} className="grid md:min-h-[34rem] md:grid-cols-2">
            <figure className="relative m-0 h-64 sm:h-96 md:h-auto">
              <Image
                src={room.photo.src}
                alt={room.photo.alt}
                fill
                sizes="(min-width: 768px) 544px, 100vw"
                className="object-cover"
              />
              <figcaption className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
                {room.view}
              </figcaption>
            </figure>
            <div className="flex flex-col justify-between gap-8 p-6 sm:p-12">
              <div>
                <h3 className="text-3xl font-medium tracking-[-0.035em] sm:text-5xl">{room.name}</h3>
                <p className="mt-4 max-w-md text-lg leading-8 text-(--quiet)">{room.text}</p>
              </div>
              <dl className="m-0 flex flex-wrap justify-between gap-4 border-t border-(--line) pt-5">
                <div>
                  <dt className="text-sm text-(--quiet)">Sleeps</dt>
                  <dd className="m-0">{room.sleeps}</dd>
                </div>
                <div>
                  <dt className="text-sm text-(--quiet)">A night, with breakfast</dt>
                  <dd className="m-0 text-2xl font-medium tracking-[-0.02em] tabular-nums">£{room.price}</dd>
                </div>
              </dl>
            </div>
          </article>
        ))}
      </Stack>
    </section>
  );
}
