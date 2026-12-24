"use client";

import Link from "next/link";
import { useState, type ReactElement } from "react";
import { Breadcrumbs } from "anwyn/breadcrumbs";
import "anwyn/breadcrumbs.css";

interface Folder {
  name: string;
  note?: string;
  inside?: Folder[];
}

/** The guest house's papers. */
const files: Folder = {
  name: "Ashgrove",
  inside: [
    {
      name: "Guests",
      inside: [
        {
          name: "Winter stays",
          inside: [
            {
              name: "January 2027",
              inside: [
                {
                  name: "Morag Sinclair",
                  inside: [
                    { name: "Booking", note: "The Loft, three nights from Friday the 8th." },
                    { name: "Breakfast", note: "Kippers, no toast. Tea before the walk, not after." },
                  ],
                },
                { name: "Jonas Weber", note: "Coming by the late ferry. Leave the porch light on." },
              ],
            },
            { name: "February 2027", note: "Nobody yet. The boiler man comes on the 3rd." },
          ],
        },
        { name: "Regulars", note: "Eleven people who get the same room without asking." },
      ],
    },
    { name: "Rooms", note: "Loft, Harbour, Garden and Byre, with where each key hangs." },
    { name: "Recipes", note: "The bread, the other bread, and the soup." },
  ],
};

const HouseIcon = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2.5 7.25 8 2.75l5.5 4.5M4 6.25v7h8v-7" />
  </svg>
);

const deepest = ["Guests", "Winter stays", "January 2027", "Morag Sinclair"];
const widths = [
  { name: "Wide", width: "100%" },
  { name: "Half", width: "24rem" },
  { name: "Phone", width: "15rem" },
] as const;

const button =
  "min-h-11 rounded-lg px-4 text-left outline-offset-2 transition-colors hover:bg-foreground/5 focus-visible:outline-2";

export function BreadcrumbsDemo(): ReactElement {
  const [path, setPath] = useState<readonly string[]>(deepest);
  const [width, setWidth] = useState<string>("100%");
  const trail = path.reduce<Folder[]>(
    (found, name) => {
      const next = found[found.length - 1].inside?.find((folder) => folder.name === name);
      return next ? [...found, next] : found;
    },
    [files],
  );
  const here = trail[trail.length - 1];

  return (
    <div className="mt-12">
      <div
        className="max-w-full rounded-2xl border border-rule p-5 transition-[width] duration-700 ease-out motion-reduce:transition-none sm:p-7"
        style={{ width }}
      >
        <Breadcrumbs
          items={trail.map((folder, i) => ({
            label: folder.name,
            icon: i === 0 ? HouseIcon : undefined,
            onSelect: i === trail.length - 1 ? undefined : () => setPath(path.slice(0, i)),
          }))}
        />
        <div className="mt-6 min-h-40">
          {here.inside ? (
            <ul className="-mx-4 flex flex-col">
              {here.inside.map((folder) => (
                <li key={folder.name} className="flex">
                  <button type="button" className={`${button} flex-1`} onClick={() => setPath([...path, folder.name])}>
                    {folder.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="max-w-md text-lg leading-8">{here.note}</p>
          )}
        </div>
      </div>
      <div className="mt-4 flex gap-1 text-sm" role="group" aria-label="How much room it has">
        {widths.map((size) => (
          <button
            key={size.name}
            type="button"
            aria-pressed={width === size.width}
            className={`${button} text-muted aria-pressed:bg-foreground/5 aria-pressed:text-foreground`}
            onClick={() => setWidth(size.width)}
          >
            {size.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LinksDemo(): ReactElement {
  return (
    <Breadcrumbs
      className="mt-6"
      as={Link}
      label="These docs"
      separator="/"
      items={[{ label: "Anwyn", href: "/" }, { label: "Sections", href: "/sections" }, { label: "Breadcrumbs" }]}
    />
  );
}
