"use client";

import Image from "next/image";
import { Sideways } from "anwyn/sideways";
import "anwyn/sideways.css";

interface Season {
  when: string;
  words: string;
  photo?: string;
  alt?: string;
  width: string;
}

const year: Season[] = [
  {
    when: "January",
    words: "Snow down to the top fields. Feed goes up by sledge.",
    photo: "p29-wide.jpg",
    alt: "Snow on steep slopes under high peaks",
    width: "w-[42rem]",
  },
  {
    when: "March",
    words: "The thaw. Every burn is loud and brown.",
    photo: "p15.jpg",
    alt: "A waterfall above a bed of broken stone",
    width: "w-[22rem]",
  },
  {
    when: "May",
    words: "Leaves all at once, in about a week.",
    photo: "p28.jpg",
    alt: "A stream running into bright green woods",
    width: "w-[24rem]",
  },
  {
    when: "June",
    words: "Clipping. Four days, everyone's neighbours, and soup at one.",
    width: "w-[20rem]",
  },
  {
    when: "July",
    words: "Clear enough to count the hills over the water.",
    photo: "p10.jpg",
    alt: "Blue water and far hills beyond the tops of firs",
    width: "w-[26rem]",
  },
  {
    when: "September",
    words: "The river drops. We walk the stock down beside it.",
    photo: "p1043-wide.jpg",
    alt: "A still river between pines, under a grey crag",
    width: "w-[40rem]",
  },
  {
    when: "November",
    words: "Cloud on the ridge, and the smell of more snow.",
    photo: "p1018-wide.jpg",
    alt: "A road winding under green cliffs and low cloud",
    width: "w-[44rem]",
  },
];

export function SidewaysDemo() {
  return (
    // As wide as the window, out of the column of words.
    <Sideways
      className="mx-[calc(50%-50vw)] mt-12"
      label="A year on the hill"
      heading={
        <h2 className="text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl">
          From the first snow to the last
        </h2>
      }
    >
      {year.map(({ when, words, photo, alt, width }) => (
        <article key={when} className={`${width} max-w-[85vw]`}>
          {photo ? (
            <div className="relative h-[clamp(15rem,52svh,30rem)] overflow-hidden rounded-3xl bg-code">
              <Image
                src={`/samples/${photo}`}
                alt={alt ?? ""}
                fill
                loading="eager"
                sizes="(min-width: 768px) 704px, 85vw"
                className="object-cover"
                data-anwyn-drift
              />
            </div>
          ) : (
            <div className="flex h-[clamp(15rem,52svh,30rem)] items-center rounded-3xl bg-code p-8">
              <p className="text-2xl leading-9 tracking-[-0.02em] text-balance">{words}</p>
            </div>
          )}
          <h3 className="mt-4 text-lg font-medium tracking-[-0.02em]">{when}</h3>
          {photo ? <p className="text-muted">{words}</p> : null}
        </article>
      ))}
    </Sideways>
  );
}
