"use client";

import Image from "next/image";
import { Stack } from "anwyn/stack";
import "anwyn/stack.css";

const rooms = [
  {
    name: "The Loft",
    photo: "p10.jpg",
    ground: "bg-[#ece7dc] dark:bg-[#2a2823]",
    text: "Under the roof, up a steep stair. A wide bed, a skylight and the sound of rain close by.",
    detail: "Sleeps two · shared bathroom",
    price: "£95",
  },
  {
    name: "The Byre",
    photo: "p15.jpg",
    ground: "bg-[#e3e6de] dark:bg-[#232823]",
    text: "Once the cow shed. Stone walls, its own door to the yard and room for a wet dog by the stove.",
    detail: "Sleeps two · dogs welcome",
    price: "£120",
  },
  {
    name: "Shore Room",
    photo: "p1050.jpg",
    ground: "bg-[#e1e5e8] dark:bg-[#22262a]",
    text: "Faces the loch. You can watch the tide come in without getting out of bed.",
    detail: "Sleeps two · bath",
    price: "£135",
  },
  {
    name: "Gable End",
    photo: "p1018.jpg",
    ground: "bg-[#ede4de] dark:bg-[#2b2522]",
    text: "Two rooms and a small landing, for a family or two friends who would rather not share a bed.",
    detail: "Sleeps four · shower",
    price: "£160",
  },
];

export function StackDemo() {
  return (
    <Stack as="ul" className="mt-12">
      {rooms.map(({ name, photo, ground, text, detail, price }) => (
        <article key={name} className={`grid sm:h-[27rem] sm:grid-cols-2 ${ground}`}>
          <div className="relative aspect-[4/3] sm:aspect-auto">
            <Image
              src={`/samples/${photo}`}
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 640px) 400px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-between gap-6 p-7 sm:p-10">
            <div>
              <h3 className="text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl">{name}</h3>
              <p className="mt-3 leading-7 opacity-80">{text}</p>
            </div>
            <p className="flex items-baseline justify-between gap-4">
              <span className="text-sm opacity-70">{detail}</span>
              <span className="text-2xl font-medium tabular-nums">{price}</span>
            </p>
          </div>
        </article>
      ))}
    </Stack>
  );
}
