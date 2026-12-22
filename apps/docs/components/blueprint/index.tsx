import type { ReactElement } from "react";
import type { Slug } from "@/content/pieces";
import { AnatomyBlueprint } from "./anatomy";
import { ButtonBlueprint } from "./button";
import { DevelopBlueprint } from "./develop";
import { DustBlueprint } from "./dust";
import { HoloCardBlueprint } from "./holo-card";
import { LetterBlueprint } from "./letter";
import { LitTextBlueprint } from "./lit-text";
import { PageTransitionBlueprint } from "./page-transition";
import { PondBlueprint } from "./pond";
import { ReadingLineBlueprint } from "./reading-line";
import { RoseBlueprint } from "./rose";
import { SundialBlueprint } from "./sundial";

export const drawings: Record<Slug, () => ReactElement> = {
  button: ButtonBlueprint,
  "page-transition": PageTransitionBlueprint,
  rose: RoseBlueprint,
  pond: PondBlueprint,
  dust: DustBlueprint,
  develop: DevelopBlueprint,
  letter: LetterBlueprint,
  "holo-card": HoloCardBlueprint,
  sundial: SundialBlueprint,
  "reading-line": ReadingLineBlueprint,
  "lit-text": LitTextBlueprint,
  anatomy: AnatomyBlueprint,
};

export function Drawing({ slug }: { slug: Slug }) {
  const D = drawings[slug];
  return <D />;
}
