"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Skeleton } from "anwyn/skeleton";
import "anwyn/skeleton.css";

/** Pretends to fetch: true for a while after mounting and after each call to `again`. */
function useWait(ms: number) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(timer);
  }, [loading, ms]);
  return { loading, again: () => setLoading(true) };
}

function Again({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={loading}
      className="mx-auto mt-6 block min-h-11 rounded-full px-5 text-[0.9375rem] font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground aria-disabled:opacity-50"
    >
      Load again
    </button>
  );
}

interface Guest {
  name: string;
  stay: string;
  note: string;
  photo: string;
}

const isla: Guest = {
  name: "Isla Munro",
  stay: "The loft, 14 to 18 May",
  note: "Comes for the light and walks until it goes. Would like supper kept warm, and a flask for the Quiraing on Friday.",
  photo: "p1050.jpg",
};
const example: Guest = {
  name: "Guest name",
  stay: "Their room, from when to when",
  note: "Something they told us when they wrote to book a room, which most often takes two lines, or now and then a little over that.",
  photo: "p1050.jpg",
};

function GuestCard({ guest }: { guest: Guest }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-edge bg-background">
      <div className="relative aspect-[16/9]">
        <Image
          src={`/samples/${guest.photo}`}
          alt="The coast she photographed last year"
          fill
          loading="eager"
          sizes="(min-width: 480px) 448px, 100vw"
          className="object-cover"
        />
      </div>
      <div className="p-6">
        <h3 className="text-2xl font-medium tracking-[-0.03em] text-balance">{guest.name}</h3>
        <p className="mt-1 text-muted tabular-nums">{guest.stay}</p>
        <p className="mt-4 leading-7">{guest.note}</p>
        <button
          type="button"
          className="mt-6 min-h-11 rounded-full bg-foreground px-5 text-[0.9375rem] font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground"
        >
          Write to her
        </button>
      </div>
    </article>
  );
}

export function SkeletonDemo() {
  const { loading, again } = useWait(2600);
  return (
    <div className="mt-12">
      <Skeleton loading={loading} label="Loading guest" className="mx-auto max-w-md">
        <GuestCard guest={loading ? example : isla} />
      </Skeleton>
      <Again loading={loading} onClick={again} />
    </div>
  );
}

const rooms = [
  { name: "The loft", detail: "Two skylights and a low beam", price: "£140", photo: "p29.jpg" },
  { name: "The byre", detail: "Its own door to the garden", price: "£125", photo: "p1043.jpg" },
  { name: "Sea room", detail: "Wakes up before you do", price: "£160", photo: "p1018.jpg" },
  { name: "The box bed", detail: "For one, and a good book", price: "£80", photo: "p1039.jpg" },
];

export function ListDemo() {
  const { loading, again } = useWait(2200);
  return (
    <div className="mt-6">
      <Skeleton loading={loading} label="Loading rooms">
        <ul className="divide-y divide-rule">
          {rooms.map(({ name, detail, price, photo }) => (
            <li key={name} className="flex items-center gap-4 py-4">
              <Image
                src={`/samples/${photo}`}
                alt=""
                width={112}
                height={112}
                loading="eager"
                className="size-14 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{name}</p>
                <p className="truncate text-muted">{detail}</p>
              </div>
              <p className="tabular-nums">{price}</p>
            </li>
          ))}
        </ul>
      </Skeleton>
      <Again loading={loading} onClick={again} />
    </div>
  );
}
