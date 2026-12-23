import type { ReactElement } from "react";
import type { Slug } from "@/content/pieces";
import { AnatomyBlueprint } from "./anatomy";
import { BentoBlueprint } from "./bento";
import { ButtonBlueprint } from "./button";
import { CommandMenuBlueprint } from "./command-menu";
import { CounterBlueprint } from "./counter";
import { DevelopBlueprint } from "./develop";
import { DialogBlueprint } from "./dialog";
import { DustBlueprint } from "./dust";
import { HoloCardBlueprint } from "./holo-card";
import { LetterBlueprint } from "./letter";
import { LiquidBlueprint } from "./liquid";
import { LitTextBlueprint } from "./lit-text";
import { PageTransitionBlueprint } from "./page-transition";
import { PondBlueprint } from "./pond";
import { ReadingLineBlueprint } from "./reading-line";
import { RoseBlueprint } from "./rose";
import { SortableBlueprint } from "./sortable";
import { SundialBlueprint } from "./sundial";
import { TabsBlueprint } from "./tabs";
import { ToastBlueprint } from "./toast";

export const drawings: Record<Slug, () => ReactElement> = {
  button: ButtonBlueprint,
  liquid: LiquidBlueprint,
  dialog: DialogBlueprint,
  toast: ToastBlueprint,
  "command-menu": CommandMenuBlueprint,
  "page-transition": PageTransitionBlueprint,
  tabs: TabsBlueprint,
  counter: CounterBlueprint,
  bento: BentoBlueprint,
  sortable: SortableBlueprint,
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
