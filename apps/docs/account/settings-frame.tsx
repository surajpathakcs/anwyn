"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar } from "anwyn/avatar";
import { Button } from "anwyn/button";
import { Confirmer } from "anwyn/confirm";
import { Empty } from "anwyn/empty";
import { Skeleton } from "anwyn/skeleton";
import { toast, Toaster } from "anwyn/toast";
import "anwyn/avatar.css";
import "anwyn/button.css";
import "anwyn/confirm.css";
import "anwyn/empty.css";
import "anwyn/skeleton.css";
import "anwyn/toast.css";
import { api } from "./api";
import { base, product } from "./base";
import { useAccount } from "./session";
import { rise } from "./stage";

const pages = [
  { label: "Profile", href: `${base}/settings` },
  { label: "Team", href: `${base}/settings/team` },
  { label: "Billing", href: `${base}/settings/billing` },
];

/** The top line and the menu around every settings page. It sends away whoever shouldn't be here. */
export function SettingsFrame({ children }: { children: ReactNode }) {
  const { session, failed, again, put, ask } = useAccount();
  const path = usePathname();
  const router = useRouter();
  const elsewhere = session === null ? base : session && !session.company ? `${base}/welcome` : null;

  useEffect(() => {
    if (elsewhere) router.replace(elsewhere);
  }, [elsewhere, router]);

  async function leave() {
    const answer = await ask(() => api.signOut());
    if (answer.ok || answer.reason === "signed-out") put(null);
    else toast.failed("You're still signed in", { text: answer.message });
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <div className="mx-auto max-w-[62rem] px-5 pb-28 sm:px-8">
        <header className="flex min-h-20 items-center justify-between gap-4">
          <span className="text-lg font-medium tracking-[-0.03em]">{product.name}</span>
          {session?.company ? (
            <div className={`flex min-w-0 items-center gap-3 ${rise}`}>
              <div className="min-w-0 text-end text-sm leading-tight max-sm:hidden">
                <p className="truncate">{session.user.name || session.user.email}</p>
                <p className="mt-0.5 truncate text-muted-foreground">{session.company.name}</p>
              </div>
              <Avatar name={session.user.name || session.user.email} />
              <Button variant="plain" onClick={leave}>
                Sign out
              </Button>
            </div>
          ) : null}
        </header>

        <div className="mt-4 grid gap-x-14 gap-y-10 md:mt-10 md:grid-cols-[11rem_minmax(0,44rem)]">
          <nav aria-label="Settings" className="max-md:-mx-1 max-md:border-b max-md:border-border">
            <ul className="flex gap-1 md:sticky md:top-10 md:flex-col">
              {pages.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={path === href ? "page" : undefined}
                    className="relative flex min-h-11 items-center rounded-xl px-3 text-muted-foreground transition-colors duration-300 hover:text-foreground aria-[current]:text-foreground max-md:after:absolute max-md:after:inset-x-3 max-md:after:-bottom-px max-md:after:h-px max-md:after:bg-foreground max-md:after:opacity-0 max-md:after:transition-opacity max-md:after:duration-600 max-md:aria-[current]:after:opacity-100 md:aria-[current]:bg-foreground/5"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <main className="min-w-0">
            {failed ? (
              <Failed again={again} />
            ) : session?.company ? (
              <div key={path} className={rise}>
                {children}
              </div>
            ) : (
              <Waiting />
            )}
          </main>
        </div>
      </div>
      <Confirmer />
      <Toaster />
    </div>
  );
}

/** What a page looks like before it's here. */
export function Waiting() {
  return (
    <Skeleton loading>
      <h1 className="text-2xl">Your settings</h1>
      <p className="mt-3">What people see, and how you sign in here.</p>
      {[0, 1, 2].map((row) => (
        <div key={row} className="mt-8 flex items-center gap-4">
          <Avatar name="" />
          <p>Somebody with a name</p>
        </div>
      ))}
    </Skeleton>
  );
}

export function Failed({ again }: { again: () => void }) {
  return (
    <Empty
      live
      picture={null}
      title="This didn't load"
      text="Nothing is lost. It may be your connection, or us."
      action={<Button onClick={again}>Try again</Button>}
    />
  );
}

/** A page's name and the line under it. */
export function PageTitle({ children, text }: { children: ReactNode; text: ReactNode }) {
  return (
    <header>
      <h1 className="text-3xl font-medium tracking-[-0.035em]">{children}</h1>
      <p className="mt-2 leading-7 text-pretty text-muted-foreground">{text}</p>
    </header>
  );
}

/** One matter on a page, under a thin line. */
export function Part({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="text-lg font-medium tracking-[-0.015em]">{title}</h2>
      {text ? <p className="mt-1.5 max-w-prose leading-7 text-pretty text-muted-foreground">{text}</p> : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}

interface Row<T> {
  item: T;
  key: string;
  isNew: boolean;
  isGone: boolean;
}

/** A list whose rows open when they arrive and fold when they leave, so nothing jumps. */
export function SoftList<T>({
  items,
  idOf,
  children,
}: {
  items: readonly T[];
  idOf: (item: T) => string;
  children: (item: T) => ReactNode;
}) {
  const [seen, setSeen] = useState(items);
  const [rows, setRows] = useState<Row<T>[]>(() =>
    items.map((item) => ({ item, key: idOf(item), isNew: false, isGone: false })),
  );
  if (seen !== items) {
    setSeen(items);
    const now = new Map(items.map((item) => [idOf(item), item]));
    const kept = rows.map((row): Row<T> => {
      if (!now.has(row.key)) return { ...row, isGone: true };
      const item = now.get(row.key) as T;
      now.delete(row.key);
      return { ...row, item, isGone: false };
    });
    setRows([...kept, ...[...now].map(([key, item]): Row<T> => ({ item, key, isNew: true, isGone: false }))]);
  }
  const drop = (key: string) => setRows((old) => old.filter((row) => row.key !== key || !row.isGone));

  return (
    <ul>
      {rows.map(({ item, key, isNew, isGone }) => (
        <li
          key={key}
          inert={isGone}
          onTransitionEnd={(event) => {
            if (isGone && event.target === event.currentTarget && event.propertyName === "grid-template-rows")
              drop(key);
          }}
          className={`group grid transition-[grid-template-rows,opacity] duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:duration-1 ${
            isGone ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"
          } ${isNew ? "starting:grid-rows-[0fr] starting:opacity-0" : ""}`}
        >
          <div className="min-h-0 min-w-0 overflow-clip [overflow-clip-margin:4px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border py-4">
              {children(item)}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const units = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const;

/** "2 hours ago", "in 6 days". */
export function fromNow(iso: string): string {
  const away = Date.parse(iso) - Date.now();
  const [unit, size] = units.find(([, length]) => Math.abs(away) >= length) ?? units[2];
  if (Math.abs(away) < 60_000) return "just now";
  return new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" }).format(Math.round(away / size), unit);
}
