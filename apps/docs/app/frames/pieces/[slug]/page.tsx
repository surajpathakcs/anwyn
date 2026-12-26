import type { ComponentType } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoardDemo } from "@/app/(docs)/board/demo";
import { ChatDemo } from "@/app/(docs)/chat/demo";
import { DataGridDemo } from "@/app/(docs)/data-grid/demo";
import { DataTableDemo } from "@/app/(docs)/data-table/demo";
import { EventCalendarDemo } from "@/app/(docs)/event-calendar/demo";
import { FlowDemo } from "@/app/(docs)/flow/demo";
import { MarkdownDemo } from "@/app/(docs)/markdown/demo";
import { SheetImportDemo } from "@/app/(docs)/sheet-import/demo";
import type { Roomy } from "@/components/doc/views";

const demos: Record<Roomy, ComponentType> = {
  board: BoardDemo,
  chat: ChatDemo,
  "data-grid": DataGridDemo,
  "data-table": DataTableDemo,
  "event-calendar": EventCalendarDemo,
  flow: FlowDemo,
  markdown: MarkdownDemo,
  "sheet-import": SheetImportDemo,
};

export const metadata: Metadata = { title: "Component", robots: { index: false } };
export const generateStaticParams = () => Object.keys(demos).map((slug) => ({ slug }));

/** A large piece with a page to itself. */
export default async function PieceFrame({ params }: PageProps<"/frames/pieces/[slug]">) {
  const { slug } = await params;
  if (!Object.hasOwn(demos, slug)) notFound();
  const Demo = demos[slug as Roomy];
  return (
    <main className="mx-auto w-full max-w-[90rem] px-4 py-6 sm:px-10">
      <Demo />
    </main>
  );
}
