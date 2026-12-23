import type { Metadata } from "next";
import { SectionGallery } from "@/components/sections/gallery";
import { sections } from "@/content/sections";

export const metadata: Metadata = {
  title: "Sections",
  description: "Whole parts of a page, ready to copy into your project and fill with your own words.",
};

export default function SectionsPage() {
  return (
    <main data-wide className="mx-auto w-full max-w-6xl flex-1 px-6 pt-16 pb-32">
      <h1 className="text-4xl font-medium tracking-tight">Sections</h1>
      <p className="mt-4 mb-14 max-w-xl text-lg leading-8 text-muted">
        Whole parts of a page. One command puts the file in your project, with your words at the top of it to change.
        They take their colours from your theme.
      </p>
      <SectionGallery sections={sections} />
    </main>
  );
}
