"use client";

import { Button, HoldButton, LiquidButton, MagneticButton, PourButton, RollButton, SlideButton } from "anwyn/button";
import "anwyn/button.css";
import { Likes, Morphs } from "@/app/(docs)/button/gallery";

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The buttons side by side, for a card: their own page gives each a panel. */
export function Buttons() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-7">
      <RollButton className="text-xl [--anwyn-button-color:#2f4a3c] [--anwyn-button-ink:#f6f2e7]">
        Start a project
      </RollButton>
      <LiquidButton className="text-xl [--anwyn-button-color:#c4502e] [--anwyn-button-ink:#fff6ec]">
        Come on in
      </LiquidButton>
      <PourButton className="text-xl">See the work</PourButton>
      <MagneticButton className="rounded-full text-lg">Get in touch</MagneticButton>
      <HoldButton className="text-lg" onConfirm={() => after(900)}>
        Hold to delete
      </HoldButton>
      <SlideButton onConfirm={() => after(1200)}>Slide to pay</SlideButton>
      <div className="flex gap-4">
        <Morphs />
      </div>
      <Likes />
      <Button className="text-lg" onClick={() => after(600)}>
        Save changes
      </Button>
    </div>
  );
}
