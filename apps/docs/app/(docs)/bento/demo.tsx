"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Bento, BentoCard } from "anwyn/bento";
import "anwyn/bento.css";
import { Counter } from "anwyn/counter";
import "anwyn/counter.css";
import { Rose } from "anwyn/rose";
import { Sundial } from "anwyn/sundial";
import "anwyn/sundial.css";

const Photo = ({ name }: { name: string }) => (
  <Image
    src={`/samples/${name}.jpg`}
    alt=""
    fill
    loading="eager"
    sizes="(min-width: 832px) 832px, 100vw"
    className="object-cover"
  />
);
const Story = ({ children }: { children: ReactNode }) => (
  <div className="max-w-xl space-y-4 text-lg leading-8">{children}</div>
);

/** A page for a lodge that doesn't exist, with other pieces living in its cards. */
export function BentoDemo() {
  return (
    <div className="mt-12 lg:-mx-24">
      <Bento>
        <BentoCard
          size="large"
          over
          title="Lysefjord"
          text="Norway, from the ledge"
          detail={
            <Story>
              <p>
                The path takes two hours and most of it is stone. Then the ground stops, and the fjord is under you.
              </p>
              <p>Go early. By ten there are other people; at six there is only the wind and the sound of the ferry.</p>
            </Story>
          }
        >
          <Photo name="p1015" />
        </BentoCard>
        <BentoCard
          size="tall"
          over
          title="Cold water"
          text="Ten minutes on foot"
          detail={
            <Story>
              <p>The pool below the falls is four degrees in July. Nobody stays in long, and everybody goes back.</p>
            </Story>
          }
        >
          <Photo name="p15" />
        </BentoCard>
        <BentoCard title="Metres down" text="To the water">
          <p className="grid h-full place-items-end justify-start px-5 text-[clamp(3rem,9cqw,5.5rem)] font-medium leading-none tracking-[-0.04em]">
            <Counter value={604} from={0} />
          </p>
        </BentoCard>
        <BentoCard title="The sun, now" text="At the ledge">
          <div className="grid h-full place-items-center pt-4">
            <Sundial
              place="Preikestolen"
              latitude={58.986}
              longitude={6.188}
              timeZone="Europe/Oslo"
              className="w-full [--anwyn-sundial-size:7.6rem]"
            />
          </div>
        </BentoCard>
        <BentoCard title="In the garden" text="Until October">
          <Rose palette={["#8d3f33", "#c9705a", "#e3a08a", "#5b7a5f"]} className="mx-auto h-full" />
        </BentoCard>
        <BentoCard
          title="No signal."
          text="You'll be fine."
          className="[--anwyn-bento-card:#2f4a3c] [--anwyn-bento-ink:#f6f2e7] [--anwyn-bento-light:rgb(246_242_231/0.8)] [--anwyn-bento-quiet:rgb(246_242_231/0.8)] [&_.anwyn-bento-words]:mt-auto [&_:is(h3,p)]:!text-[1.4rem] [&_:is(h3,p)]:!leading-tight [&_:is(h3,p)]:!tracking-tight"
        />
        <BentoCard
          size="wide"
          over
          title="The road in"
          text="One bus a day"
          detail={
            <Story>
              <p>The bus leaves at ten past four. If you miss it, there is a very good bakery beside the stop.</p>
            </Story>
          }
        >
          <Photo name="p1018" />
        </BentoCard>
      </Bento>
    </div>
  );
}
