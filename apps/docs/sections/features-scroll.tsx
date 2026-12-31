"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

function Reminder() {
  return (
    <div className="space-y-4 text-[0.9375rem] leading-relaxed">
      <p className="border-b border-border pb-4 text-muted-foreground">
        To <span className="text-foreground">Maya at North Wall</span>
      </p>
      <p>Hi Maya,</p>
      <p>Just a nudge about the invoice for the second half of the website. It was due on Tuesday.</p>
      <p>If it’s already on its way, ignore me.</p>
      <p>Tom</p>
      <p className="border-t border-border pt-4 text-muted-foreground">Goes out tomorrow at 9:00</p>
    </div>
  );
}

const habits = [
  { who: "Harbour Coffee", days: 3 },
  { who: "Fern & Daughters", days: 11 },
  { who: "North Wall Climbing", days: 26 },
];

function Habits() {
  return (
    <div>
      <p className="text-sm text-muted-foreground">Days until they pay</p>
      <ul className="mt-6 space-y-6">
        {habits.map(({ who, days }) => (
          <li key={who}>
            <span className="flex justify-between">
              {who} <span className="tabular-nums">{days}</span>
            </span>
            <span className="mt-2.5 block h-1.5 rounded-full bg-foreground/8">
              <span className="block h-full rounded-full bg-foreground" style={{ width: `${(days / 30) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Payment() {
  return (
    <div>
      <p className="text-sm text-muted-foreground">Invoice 0142 from Tom Reid</p>
      <p className="mt-1 text-5xl font-medium tracking-[-0.04em] tabular-nums">£3,600</p>
      <dl className="mt-8 space-y-3 text-[0.9375rem]">
        {[
          ["Website, second half", "£3,000"],
          ["VAT", "£600"],
        ].map(([what, sum]) => (
          <div key={what} className="flex justify-between">
            <dt className="text-muted-foreground">{what}</dt>
            <dd className="tabular-nums">{sum}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 rounded-xl bg-foreground py-3.5 text-center font-medium text-background">Pay by bank</p>
    </div>
  );
}

export interface Feature {
  name: string;
  text: string;
  picture: ReactNode;
  /** Goes behind the picture. Without one, it's a quiet grey. */
  photo?: string;
}

const ours: readonly Feature[] = [
  {
    name: "It writes the reminder",
    text: "In your words, at a decent hour, and only when it’s needed. You can read it before it goes.",
    picture: <Reminder />,
    photo: "/samples/p1050.jpg",
  },
  {
    name: "It knows who pays late",
    text: "See how long each client really takes, and ask for a deposit from the slow ones.",
    picture: <Habits />,
    photo: "/samples/p10.jpg",
  },
  {
    name: "It takes the payment",
    text: "Clients pay from the invoice itself, straight from their bank. Nothing to type in twice.",
    picture: <Payment />,
    photo: "/samples/p1015.jpg",
  },
];

interface FeaturesScrollProps {
  title?: string;
  /** Three or four, each with a picture of about 320px wide. */
  features?: readonly Feature[];
}

/** The words stay still while the pictures scroll past, and the one in view is lit. */
export function FeaturesScroll({
  title = "The part of the job nobody likes, done for you",
  features = ours,
}: FeaturesScrollProps) {
  const pictures = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const items = [...(pictures.current?.children ?? [])];
    // Only a line across the middle of the screen counts, so there is one at a time.
    const watch = new IntersectionObserver(
      (entries) => {
        const here = entries.find((entry) => entry.isIntersecting);
        if (here) setCurrent(items.indexOf(here.target));
      },
      { rootMargin: "-50% 0px" },
    );
    items.forEach((item) => watch.observe(item));
    return () => watch.disconnect();
  }, []);

  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-x-20 lg:grid-cols-[1fr_1.15fr]">
        <div className="lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:self-start">
          <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.035em] text-balance sm:text-5xl">{title}</h2>
          <ul aria-hidden="true" className="mt-12 hidden space-y-8 lg:block">
            {features.map(({ name, text }, i) => (
              <li
                key={name}
                className={`max-w-md transition-opacity duration-500 ${i === current ? "" : "opacity-30"}`}
              >
                <p className="text-xl font-medium tracking-[-0.015em]">{name}</p>
                <p className="mt-2 leading-relaxed text-pretty text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <ol ref={pictures} className="mt-14 space-y-16 lg:mt-0 lg:space-y-6 lg:py-[12svh]">
          {features.map(({ name, text, picture, photo }) => (
            <li key={name}>
              <div className="mb-6 lg:sr-only">
                <h3 className="text-xl font-medium tracking-[-0.015em]">{name}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
              </div>
              <div className="relative isolate flex items-center justify-center overflow-hidden rounded-3xl bg-foreground/5 px-5 py-14 lg:h-[76svh]">
                {photo ? (
                  <img src={photo} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
                ) : null}
                <div className="w-full max-w-sm rounded-2xl bg-background p-7 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-24px_rgb(0_0_0/0.18)]">
                  {picture}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
