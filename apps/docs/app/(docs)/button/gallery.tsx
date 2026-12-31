"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import {
  Button,
  ExpandButton,
  GlassButton,
  HoldButton,
  LikeButton,
  LiquidButton,
  MagneticButton,
  MorphButton,
  PourButton,
  RollButton,
  SlideButton,
} from "anwyn/button";
import "anwyn/button.css";

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const line = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const Heart = () => (
  <svg {...line}>
    <path d="M12 19.5S4.5 15 4.5 9.6A4.1 4.1 0 0 1 12 7.3a4.1 4.1 0 0 1 7.5 2.3C19.5 15 12 19.5 12 19.5Z" />
  </svg>
);
const Share = () => (
  <svg {...line}>
    <path d="M12 15V4.5M8 8.2l4-3.7 4 3.7M5 13v4.5A2 2 0 0 0 7 19.5h10a2 2 0 0 0 2-2V13" />
  </svg>
);
const Bookmark = () => (
  <svg {...line}>
    <path d="M7 4.5h10v15l-5-3.8-5 3.8z" />
  </svg>
);

/** One button in its own space, with its name and what to do with it. */
function Tile({
  name,
  hint,
  wide = false,
  photo = false,
  children,
}: {
  name: string;
  hint: string;
  wide?: boolean;
  photo?: boolean;
  children: ReactNode;
}) {
  return (
    <li
      className={`relative isolate flex min-h-72 flex-col overflow-hidden panel p-6 ${wide ? "sm:col-span-2" : ""} ${photo ? "bg-[#3b4636] text-white" : ""}`}
    >
      {photo ? (
        <Image
          src="/samples/p1018.jpg"
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 640px) 800px, 100vw"
          className="-z-10 object-cover"
        />
      ) : null}
      <div className="flex flex-1 flex-wrap items-center justify-center gap-4">{children}</div>
      <p className="flex flex-wrap justify-between gap-x-4 text-sm">
        <span className="font-medium">{name}</span>
        <span className={photo ? "text-white/85" : "text-muted"}>{hint}</span>
      </p>
    </li>
  );
}

export function Morphs() {
  const [on, setOn] = useState({ menu: false, play: false, copy: false, plus: false });
  const labels = { menu: "Menu", play: "Play", copy: "Copy", plus: "Add" };
  return (Object.keys(labels) as (keyof typeof labels)[]).map((icon) => (
    <MorphButton
      key={icon}
      icon={icon}
      label={labels[icon]}
      pressed={on[icon]}
      onClick={() => setOn((was) => ({ ...was, [icon]: !was[icon] }))}
      className="text-lg"
    />
  ));
}

export function Likes() {
  const [liked, setLiked] = useState(false);
  return <LikeButton className="text-xl" liked={liked} onLikedChange={setLiked} count={liked ? 129 : 128} />;
}

/** Every button, live. */
export function ButtonGallery() {
  return (
    <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Tile name="Roll" hint="Point at it" wide>
        <RollButton className="text-xl [--anwyn-button-color:#2f4a3c] [--anwyn-button-ink:#f6f2e7]">
          Start a project
        </RollButton>
      </Tile>
      <Tile name="Liquid" hint="Point at it, then leave" wide>
        <LiquidButton className="text-xl [--anwyn-button-color:#c4502e] [--anwyn-button-ink:#fff6ec]">
          Come on in
        </LiquidButton>
      </Tile>
      <Tile name="Pour" hint="Point at it from any side, then press it" wide>
        <PourButton className="text-xl">Start a project</PourButton>
        <PourButton className="text-xl [--anwyn-button-color:#2f4a3c] dark:[--anwyn-button-color:#b9cfae]">
          See the work
        </PourButton>
      </Tile>
      <Tile name="Magnetic" hint="Come near it">
        <MagneticButton className="rounded-full text-lg">Get in touch</MagneticButton>
      </Tile>
      <Tile name="Hold" hint="Tap it, then hold it">
        <HoldButton className="text-lg" onConfirm={() => after(900)}>
          Hold to delete
        </HoldButton>
      </Tile>
      <Tile name="Glass" hint="For photographs" wide photo>
        <GlassButton className="text-xl">Book a stay</GlassButton>
      </Tile>
      <Tile name="Slide" hint="Drag it across">
        <SlideButton onConfirm={() => after(1200)}>Slide to pay</SlideButton>
      </Tile>
      <Tile name="Morph" hint="Press each one">
        <Morphs />
      </Tile>
      <Tile name="Like" hint="Press it, then again">
        <Likes />
      </Tile>
      <Tile name="Expand" hint="Point at one">
        <div className="flex flex-wrap justify-center gap-2">
          <ExpandButton icon={<Heart />} className="text-lg">
            Like
          </ExpandButton>
          <ExpandButton icon={<Bookmark />} variant="soft" className="text-lg">
            Save
          </ExpandButton>
          <ExpandButton icon={<Share />} variant="soft" className="text-lg">
            Share
          </ExpandButton>
        </div>
      </Tile>
      <Tile name="Button" hint="Press it" wide>
        <Button className="text-lg" onClick={() => after(600)}>
          Save changes
        </Button>
      </Tile>
    </ul>
  );
}
