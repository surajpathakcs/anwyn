import type { Metadata } from "next";
import { person } from "./content";
import { Visit } from "./visit";

export const metadata: Metadata = {
  title: { absolute: `${person.name}, product designer` },
  description: person.description,
};

export default function VisitorsTemplate() {
  return (
    <div className="flex-1 bg-background text-foreground">
      <Visit />
    </div>
  );
}
