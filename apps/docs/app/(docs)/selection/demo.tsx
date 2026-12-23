"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Selection } from "anwyn/selection";
import "anwyn/selection.css";

const photos = [
  { file: "p1018.jpg", name: "Low cloud on the hills" },
  { file: "p1050.jpg", name: "The stacks at low tide" },
  { file: "p15.jpg", name: "The falls after rain" },
  { file: "p1015.jpg", name: "The river from above" },
  { file: "p10.jpg", name: "Pines by the loch" },
  { file: "p1039.jpg", name: "The green gorge" },
  { file: "p29.jpg", name: "Up on the ridge" },
  { file: "p28.jpg", name: "The woods in the morning" },
  { file: "p1043.jpg", name: "The valley in the evening" },
];

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);
const share = (
  <Icon>
    <path d="M8 10V2M5 4.5 8 1.8l3 2.7M4.5 7.5H3v6.5h10V7.5h-1.5" />
  </Icon>
);
const album = (
  <Icon>
    <path d="M4 2h8M3 4.5h10M2 7h12v7H2zM8 9v3M6.5 10.5h3" />
  </Icon>
);
const bin = (
  <Icon>
    <path d="M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.6 9.5h6.8l.6-9.5" />
  </Icon>
);

const several = (n: number): string => (n === 1 ? "1 photo" : `${n} photos`);

export function SelectionDemo() {
  const [shown, setShown] = useState(photos);
  const [picked, setPicked] = useState<string[]>([]);
  const [said, setSaid] = useState("");

  const done = (words: string): void => {
    setSaid(words);
    setPicked([]);
  };

  return (
    <div className="mt-12">
      <div className="mb-4 flex min-h-7 items-baseline justify-between gap-6">
        <p className="font-medium">A week on Skye</p>
        <p className="text-sm text-muted">
          <span role="status">{said}</span>
          {shown.length < photos.length ? (
            <button type="button" className="ms-3 underline underline-offset-4" onClick={() => setShown(photos)}>
              Put them back
            </button>
          ) : null}
        </p>
      </div>
      <Selection
        className="[--anwyn-selection-columns:repeat(2,minmax(0,1fr))] sm:[--anwyn-selection-columns:repeat(3,minmax(0,1fr))]"
        label="Photos of Skye"
        items={shown}
        keyOf={(photo) => photo.file}
        nameOf={(photo) => photo.name}
        selected={picked}
        onSelectedChange={setPicked}
        thumb={(photo) => (
          <Image src={`/samples/${photo.file}`} alt="" width={256} height={256} loading="eager" draggable={false} />
        )}
        actions={[
          { id: "share", label: "Share", icon: share, onSelect: (keys) => done(`${several(keys.length)} shared`) },
          {
            id: "album",
            label: "Album",
            icon: album,
            onSelect: (keys) => done(`${several(keys.length)} in the album`),
          },
          {
            id: "delete",
            label: "Delete",
            icon: bin,
            danger: true,
            onSelect: (keys) => {
              setShown(shown.filter((photo) => !keys.includes(photo.file)));
              done(`${several(keys.length)} deleted`);
            },
          },
        ]}
      >
        {(photo) => (
          <Image
            src={`/samples/${photo.file}`}
            alt=""
            width={512}
            height={512}
            sizes="(min-width: 640px) 256px, 50vw"
            draggable={false}
            className="aspect-square w-full object-cover"
          />
        )}
      </Selection>
    </div>
  );
}
