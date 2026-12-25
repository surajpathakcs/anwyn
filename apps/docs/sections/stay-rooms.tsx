import type { CSSProperties } from "react";
import { Stack } from "anwyn/stack";
import "anwyn/stack.css";
import { locale, money, rooms } from "./stay";

const colours = {
  "--anwyn-stack-ground": "color-mix(in oklab, var(--foreground) 6%, var(--background))",
  "--anwyn-stack-colour": "var(--foreground)",
} as CSSProperties;
const price = new Intl.NumberFormat(locale, money);

/** Each room as a large card. They gather into a stack as you scroll. */
export function StayRooms() {
  return (
    <section id="rooms" className="scroll-mt-16 bg-background px-3 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-10 px-2 text-4xl font-medium tracking-[-0.04em] sm:mb-14 sm:px-0 sm:text-6xl">The rooms</h2>
        <Stack top="5.5rem" style={colours}>
          {rooms.map(({ id, name, text, sleeps, photo, price: night }) => (
            <article key={id} className="grid md:min-h-[32rem] md:grid-cols-2">
              <img src={photo.src} alt={photo.alt} className="h-64 w-full object-cover sm:h-96 md:h-full" />
              <div className="flex flex-col justify-between gap-8 p-6 sm:p-10">
                <div>
                  <h3 className="text-3xl font-medium tracking-[-0.035em] sm:text-5xl">{name}</h3>
                  <p className="mt-4 max-w-md text-lg leading-8 text-pretty text-muted-foreground">{text}</p>
                </div>
                <dl className="flex flex-wrap justify-between gap-4 border-t border-foreground/15 pt-5">
                  <div>
                    <dt className="text-sm text-muted-foreground">Sleeps</dt>
                    <dd className="mt-1">{sleeps}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">A night, with breakfast</dt>
                    <dd className="text-2xl font-medium tracking-[-0.02em] tabular-nums">{price.format(night)}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </Stack>
      </div>
    </section>
  );
}
