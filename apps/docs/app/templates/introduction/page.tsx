import type { Metadata } from "next";
import { person } from "./content";
import { Introduction } from "./introduction";

export const metadata: Metadata = { title: { absolute: person.name }, description: person.description };

export default function IntroductionTemplate() {
  return (
    <div className="flex-1 bg-background text-foreground [--moss:#4f6b3f] dark:[--moss:#a5bf93]">
      <main className="mx-auto max-w-4xl px-6 pt-24 pb-32 sm:px-10 sm:pt-40 sm:pb-48">
        <Introduction />
      </main>
    </div>
  );
}
