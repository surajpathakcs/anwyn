"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "anwyn/avatar";
import "anwyn/avatar.css";
import { Chart } from "anwyn/chart";
import "anwyn/chart.css";
import { Chat, Composer, type ChatMessage } from "anwyn/chat";
import "anwyn/chat.css";
import { RadioCards, Switch } from "anwyn/choice";
import "anwyn/choice.css";
import { Calendar } from "anwyn/date-picker";
import "anwyn/date-picker.css";
import { Form, FormButton } from "anwyn/form";
import "anwyn/form.css";
import { GlassCarousel } from "anwyn/glass-carousel";
import "anwyn/glass-carousel.css";
import { Input } from "anwyn/input";
import "anwyn/input.css";
import { Upload } from "anwyn/upload";
import "anwyn/upload.css";
import { pieces, type Slug } from "@/content/pieces";
import { States } from "./states";

const wait = (time: number) => new Promise<void>((done) => setTimeout(done, time));

/** A piece at work, and under it its name, which leads to its page. */
function Card({
  slugs,
  children,
  className = "",
}: {
  slugs: readonly Slug[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex min-w-0 flex-col rounded-[calc(var(--anwyn-radius,0.875rem)*1.5)] border border-edge bg-background shadow-[0_1px_2px_rgb(0_0_0/0.03),0_12px_32px_-20px_rgb(0_0_0/0.12)] ${className}`}
    >
      <div className="flex-1 p-5 sm:p-6">{children}</div>
      <p className="flex flex-wrap gap-x-4 px-5 pb-2 text-sm sm:px-6">
        {slugs.map((slug) => (
          <Link
            key={slug}
            href={`/${slug}`}
            className="group flex min-h-11 items-center gap-1.5 text-muted transition-colors hover:text-foreground"
          >
            {pieces.find((piece) => piece.slug === slug)?.name}
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        ))}
      </p>
    </section>
  );
}

const team = [
  { name: "Isla Reid", role: "Owner", status: "online" },
  { name: "Tomas Berg", role: "Admin", status: "away" },
  { name: "Ana Duarte", role: "Member", status: "online" },
] as const;

const places = [
  { src: "/samples/p1050.jpg", alt: "Sea stacks in green water below a cliff", title: "The stacks" },
  { src: "/samples/p1018-wide.jpg", alt: "A road winding under green cliffs", title: "The Quiraing", ratio: 1.45 },
  { src: "/samples/p1039.jpg", alt: "A waterfall dropping into a wooded gorge", title: "The gorge" },
  { src: "/samples/p1043-wide.jpg", alt: "Granite cliffs above a slow river", title: "The river", ratio: 1.45 },
  { src: "/samples/p29.jpg", alt: "Snow on mountains above a dark valley", title: "The pass" },
];

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const revenue = [6200, 6900, 6700, 7800, 8600, 9497].map((amount, i) => ({ month: months[i], amount }));

const reply = "Up 10% on November. Two clinics moved to the bigger plan, and nobody left.";
function Assistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "1", from: "me", content: "How was December?" },
    { id: "2", from: "them", content: reply },
  ]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const send = (text: string): void => {
    const id = String(messages.length + 2);
    const answer =
      "This one is only pretending. In your product, the answer streams in like this from your own server.";
    let at = 0;
    setBusy(true);
    setMessages((was) => [
      ...was,
      { id: `${id}-me`, from: "me", content: text },
      { id, from: "them", content: "", status: "waiting" },
    ]);
    timer.current = setInterval(() => {
      at += 6;
      const isDone = at >= answer.length;
      setMessages((was) =>
        was.map((one) =>
          one.id === id ? { ...one, content: answer.slice(0, at), status: isDone ? undefined : "streaming" } : one,
        ),
      );
      if (!isDone) return;
      clearInterval(timer.current);
      setBusy(false);
    }, 90);
  };
  const stop = (): void => {
    clearInterval(timer.current);
    setBusy(false);
    setMessages((was) => was.map((one) => (one.status ? { ...one, status: undefined } : one)));
  };

  return (
    <div className="flex h-72 flex-col gap-3">
      <Chat label="Questions about the month" messages={messages} className="min-h-0 flex-1" />
      <Composer label="Your question" placeholder="Ask anything" busy={busy} onSend={send} onStop={stop} />
    </div>
  );
}

/** Real pieces, each with its name: what the library is, before a word is read. */
export function Wall() {
  return (
    <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
        <Card slugs={["form", "input", "choice"]}>
          <Form aria-label="Add a customer" onSubmit={() => wait(900)}>
            {({ errors }) => (
              <>
                <Input label="Business" name="name" required autoComplete="off" error={errors.name} />
                <Input label="Email" name="email" type="email" required autoComplete="off" error={errors.email} />
                <RadioCards
                  label="Plan"
                  name="plan"
                  defaultValue="team"
                  columns={2}
                  options={[
                    { value: "solo", label: "Solo", detail: "£9 a month" },
                    { value: "team", label: "Team", detail: "£29 a month" },
                  ]}
                />
                <Switch label="Send a welcome email" defaultChecked />
                <FormButton>Add customer</FormButton>
              </>
            )}
          </Form>
        </Card>
        <Card slugs={["avatar"]} className="flex-1 max-lg:hidden">
          <p className="mb-5 text-sm text-muted">On the team</p>
          <ul className="grid gap-4">
            {team.map(({ name, role, status }) => (
              <li key={name} className="flex items-center gap-3">
                <Avatar name={name} status={status} />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <span className="text-sm text-muted">{role}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
        <Card slugs={["chart"]}>
          <p className="text-sm text-muted">Revenue this month</p>
          <p className="mt-1 mb-5 text-3xl font-medium tracking-[-0.03em] tabular-nums">£9,497</p>
          <Chart
            kind="bar"
            standout="last"
            label="Revenue by month"
            data={revenue}
            x="month"
            height={150}
            series={[{ id: "amount", name: "Revenue" }]}
          />
        </Card>
        <Card slugs={["chat"]} className="flex-1">
          <Assistant />
        </Card>
      </div>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
        <Card slugs={["date-picker"]}>
          <Calendar aria-label="Choose a day" className="mx-auto" />
        </Card>
        <Card slugs={["upload"]} className="flex-1 max-lg:hidden">
          <Upload
            label="Add your photos"
            hint="Nothing leaves your computer"
            onUpload={async (_, { progress }) => {
              for (let i = 1; i <= 10; i++) {
                await wait(120);
                progress(i / 10);
              }
            }}
          />
        </Card>
      </div>
      <Card slugs={["glass-carousel"]} className="overflow-hidden lg:col-span-3">
        <GlassCarousel
          label="Places to walk"
          items={places}
          defaultIndex={1}
          className="[--anwyn-glass-height:clamp(14rem,30vw,21rem)]"
        />
      </Card>
      <Card slugs={["data-table", "badge", "tabs"]} className="max-sm:hidden lg:col-span-3">
        <States />
      </Card>
    </div>
  );
}
