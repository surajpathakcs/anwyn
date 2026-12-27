"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Crop } from "anwyn/crop";
import "anwyn/crop.css";

const samples = [
  { file: "p1015.jpg", name: "The glen from the back door" },
  { file: "p1018.jpg", name: "The ridge above the house" },
  { file: "p29.jpg", name: "A guest's walking holiday" },
];

/** A picture from a blob, given back when it's replaced. */
function useResult(): [string | undefined, (blob: Blob) => void] {
  const [url, setUrl] = useState<string>();
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return [url, (blob) => setUrl(URL.createObjectURL(blob))];
}

const quiet = "cursor-pointer rounded-full border border-edge px-4 py-2 text-sm font-medium";

function Chooser({ onChoose }: { onChoose: (photo: string | Blob) => void }): ReactNode {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className={`${quiet} focus-within:outline-2`}>
        Choose a photo
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) onChoose(file);
            event.currentTarget.value = "";
          }}
        />
      </label>
      {samples.map(({ file, name }) => (
        <button
          key={file}
          type="button"
          aria-label={name}
          className="size-11 cursor-pointer rounded-xl bg-cover bg-center"
          style={{ backgroundImage: `url(/samples/${file})` }}
          onClick={() => onChoose(`/samples/${file}`)}
        />
      ))}
    </div>
  );
}

export function AvatarDemo() {
  const [photo, setPhoto] = useState<string | Blob | null>("/samples/p1015.jpg");
  const [avatar, take] = useResult();
  const place = useRef<HTMLDivElement>(null);
  return (
    <div className="mt-12 flex flex-col items-center gap-6">
      <div className="flex items-center gap-4">
        <div
          ref={place}
          role="img"
          aria-label={avatar ? "Your new portrait" : "No portrait yet"}
          className="size-20 shrink-0 rounded-full border border-edge bg-code bg-cover"
          style={avatar ? { backgroundImage: `url(${avatar})` } : undefined}
        />
        <div>
          <p className="font-medium">Your page in the guest book</p>
          <p className="text-sm text-muted">The next people in room two will see it.</p>
        </div>
      </div>
      <Chooser onChoose={setPhoto} />
      {photo ? (
        <Crop
          src={photo}
          alt="The photo being fitted"
          into={place as RefObject<HTMLElement | null>}
          onDone={(blob) => {
            take(blob);
            setPhoto(null);
          }}
          onCancel={() => setPhoto(null)}
        />
      ) : null}
    </div>
  );
}

export function CoverDemo() {
  const [cover, take] = useResult();
  const place = useRef<HTMLDivElement>(null);
  return (
    <div className="mt-6 flex flex-col items-center gap-6">
      <div
        ref={place}
        role="img"
        aria-label={cover ? "The new cover of room two" : "No cover yet"}
        className="grid aspect-video w-full max-w-sm place-items-center rounded-2xl border border-edge bg-code bg-cover text-sm text-muted"
        style={cover ? { backgroundImage: `url(${cover})` } : undefined}
      >
        {cover ? null : "Room two has no cover"}
      </div>
      <Crop
        src="/samples/p1018.jpg"
        alt="The ridge above the house"
        ratio={16 / 9}
        size={1280}
        into={place as RefObject<HTMLElement | null>}
        onDone={take}
        labels={{ done: "Use as cover" }}
      />
    </div>
  );
}
