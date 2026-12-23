import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sections } from "@/content/sections";
import { sectionComponents } from "@/sections";

export const metadata: Metadata = { title: "Section", robots: { index: false } };
export const generateStaticParams = () => sections.map(({ slug }) => ({ slug }));

export default async function SectionFrame({ params }: PageProps<"/frames/sections/[slug]">) {
  const { slug } = await params;
  const section = sections.find((one) => one.slug === slug);
  if (!section) notFound();
  const Section = sectionComponents[section.slug];
  return <Section />;
}
