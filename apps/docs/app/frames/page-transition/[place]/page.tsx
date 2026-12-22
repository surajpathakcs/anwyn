import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { places } from "../places";

export const metadata: Metadata = { title: "Sample site", robots: { index: false } };
export const generateStaticParams = () => places.map(({ slug }) => ({ place: slug }));

export default async function PlacePage({ params }: PageProps<"/frames/page-transition/[place]">) {
  const { place } = await params;
  const at = places.findIndex(({ slug }) => slug === place);
  if (at < 0) notFound();
  const { name, country, photo, line } = places[at];
  const next = places[(at + 1) % places.length];

  return (
    <main className="relative isolate flex h-dvh flex-col justify-between overflow-hidden bg-[#22332a] p-[clamp(1.1rem,4vw,2.5rem)] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element -- decoded with the page, so its picture is never blank */}
      <img src={photo} alt="" decoding="sync" className="absolute inset-0 -z-20 size-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/65 via-black/5 to-black/35" />
      <nav aria-label="Places" className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 text-sm">
        <span className="text-base font-medium tracking-tight">Farland</span>
        <span className="flex gap-5">
          {places.map(({ slug, name: label }) => (
            <Link
              key={slug}
              href={`/frames/page-transition/${slug}`}
              aria-current={slug === place ? "page" : undefined}
              className="py-1 text-white/75 transition-colors hover:text-white aria-[current]:text-white aria-[current]:underline aria-[current]:underline-offset-8"
            >
              {label}
            </Link>
          ))}
        </span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-white/85">{country}</p>
          <h1 className="-ml-[0.04em] text-[clamp(3.4rem,15vw,9.5rem)] font-medium leading-[0.92] tracking-[-0.055em]">
            {name}
          </h1>
          <p className="mt-3 text-white/85">{line}</p>
        </div>
        <Link
          href={`/frames/page-transition/${next.slug}`}
          data-next
          className="rounded-full bg-white px-6 py-3.5 text-[15px] font-medium text-[#22332a]"
        >
          {next.name} next
        </Link>
      </div>
    </main>
  );
}
