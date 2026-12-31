"use client";

import Image from "next/image";
import { useState } from "react";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";
import { toast, Toaster, type ToasterPlace } from "anwyn/toast";
import "anwyn/toast.css";

const later = (ms: number, fails = false) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (fails ? reject(new Error("offline")) : resolve()), ms));

const album = [
  { name: "p1018", place: "Quiraing" },
  { name: "p1015", place: "Lysefjord" },
  { name: "p15", place: "The falls" },
];
const places: { id: ToasterPlace; label: string }[] = [
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom", label: "Bottom" },
  { id: "top", label: "Top" },
  { id: "top-right", label: "Top right" },
];
const button =
  "h-11 cursor-pointer rounded-full bg-foreground px-5 font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground";

/** An album you can take photographs out of, and a few other things to be told about. */
export function ToastDemo() {
  const [place, setPlace] = useState<ToasterPlace>("bottom-right");
  const [gone, setGone] = useState<readonly string[]>([]);

  const remove = (photo: (typeof album)[number]) => {
    setGone((now) => [...now, photo.name]);
    toast(`${photo.place} removed`, {
      action: { label: "Undo", onPress: () => setGone((now) => now.filter((name) => name !== photo.name)) },
    });
  };
  const save = () =>
    void toast.follow(later(1800), { busy: "Saving the album", done: "Album saved", failed: "Couldn't save" });
  const send = () =>
    void toast
      .follow(later(1500, true), {
        busy: "Sending to Morag",
        done: "Sent",
        failed: "Couldn't reach Morag. The line is down again.",
      })
      .catch(() => undefined);

  return (
    <div className="mt-12 panel p-5 sm:p-8">
      <ul className="grid grid-cols-3 gap-3 sm:gap-4">
        {album.map((photo) => (
          <li key={photo.name}>
            <button
              type="button"
              disabled={gone.includes(photo.name)}
              onClick={() => remove(photo)}
              aria-label={`Remove ${photo.place}`}
              className="group relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-2xl bg-rule transition-opacity duration-500 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground disabled:cursor-default"
            >
              <Image
                src={`/samples/${photo.name}.jpg`}
                alt=""
                fill
                loading="eager"
                sizes="(min-width: 640px) 230px, 30vw"
                className="object-cover transition duration-500 group-disabled:scale-95 group-disabled:opacity-0"
              />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">Press a photograph to take it out of the album.</p>
      <div className="mt-7 flex flex-wrap gap-2">
        <button type="button" className={button} onClick={save}>
          Save the album
        </button>
        <button type="button" className={button} onClick={send}>
          Send it to Morag
        </button>
        <button
          type="button"
          className={button}
          onClick={() => toast("The ferry is late", { text: "It leaves at ten past five now, from the other pier." })}
        >
          Any news?
        </button>
      </div>
      <div data-page-only="" className="mt-8 border-t border-rule pt-6">
        <Tabs
          label="Where messages show"
          tabs={places}
          value={place}
          onValueChange={(id) => setPlace(id as ToasterPlace)}
        />
      </div>
      <Toaster place={place} />
    </div>
  );
}
