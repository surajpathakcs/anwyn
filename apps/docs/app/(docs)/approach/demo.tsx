"use client";

import Image from "next/image";
import { Approach } from "anwyn/approach";
import "anwyn/approach.css";

export function ApproachDemo() {
  return (
    // Out of the text column, to the full width of the window.
    <div className="mt-12 ms-[calc(50%-50vw)] w-screen">
      <Approach
        media={
          <Image
            src="/samples/p1018-wide.jpg"
            alt="A narrow road curving below green cliffs under a pale, cloudy sky."
            fill
            sizes="100vw"
          />
        }
        title={
          <>
            The glen
            <br />
            comes to you
          </>
        }
      >
        <p className="text-3xl font-medium tracking-tight text-balance sm:text-5xl">Stay where the road runs out.</p>
        <p className="mt-4 text-lg leading-8">Four rooms under the cliffs, a stove that is always lit.</p>
        <p className="text-lg leading-8">Breakfast when you wake, and no hurry after it.</p>
        <p className="mt-6">
          <a href="#what" className="underline underline-offset-4">
            Read how it works
          </a>
        </p>
      </Approach>
    </div>
  );
}
