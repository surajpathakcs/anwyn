"use client";

import { cloneElement, isValidElement, type ReactElement } from "react";
import { Button } from "anwyn/button";
import { Navbar, type NavbarItem } from "anwyn/navbar";
import "anwyn/button.css";
import "anwyn/navbar.css";

// Its link is for your front page.
const brand = { name: "Farland", href: "#home" };
const product = [
  { name: "Invoices", text: "Written and sent in a minute", href: "#invoices" },
  { name: "Reminders", text: "Polite, and sent for you", href: "#reminders" },
  { name: "Payments", text: "By bank or by card", href: "#payments" },
  { name: "Reports", text: "Who pays, and how late", href: "#reports" },
];
const story = {
  photo: "/samples/p1018.jpg",
  title: "How Harbour Coffee stopped chasing",
  text: "Read their story",
  href: "#harbour-coffee",
};
const company = [
  { name: "About", text: "Six people in Leeds", href: "#about" },
  { name: "Journal", text: "What we built, and why", href: "#journal" },
  { name: "Jobs", text: "One open right now", href: "#jobs" },
];

function Links({ links, className = "" }: { links: typeof product; className?: string }) {
  return (
    <ul className={className}>
      {links.map(({ name, text, href }) => (
        <li key={name}>
          <a href={href} className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-foreground/6">
            <span className="block font-medium">{name}</span>
            <span className="mt-0.5 block text-muted-foreground">{text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const menu: readonly NavbarItem[] = [
  {
    id: "product",
    label: "Product",
    panel: (
      <div className="grid w-168 max-w-full gap-3 md:grid-cols-[1fr_14rem]">
        <Links links={product} className="grid content-start gap-1 sm:grid-cols-2" />
        <a
          href={story.href}
          className="relative isolate flex min-h-40 flex-col justify-end overflow-hidden rounded-2xl p-4 text-white"
        >
          <img src={story.photo} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 to-black/5" />
          <span className="font-medium text-balance">{story.title}</span>
          <span className="mt-1 text-white/85">{story.text}</span>
        </a>
      </div>
    ),
  },
  { id: "company", label: "Company", panel: <Links links={company} className="w-72 max-w-full" /> },
  { id: "pricing", label: "Pricing", href: "#pricing" },
  { id: "docs", label: "Docs", href: "#docs" },
];

export interface HeaderProps {
  name?: string;
  /** Where the name leads: your front page. */
  home?: string;
  items?: readonly NavbarItem[];
  signIn?: string;
  start?: string;
  /** What the links are made with, such as Next.js's: `<Link href="/" />`. Each fills in its own address. */
  render?: ReactElement<{ href?: string; className?: string }>;
}

/** Your name, where things are, and the one thing to press. On a phone the links open as a page of their own. */
export function Header({
  name = brand.name,
  home = brand.href,
  items = menu,
  signIn = "#sign-in",
  start = "#start",
  render = <a />,
}: HeaderProps) {
  const front = { href: home, className: "text-xl font-medium tracking-[-0.03em]" };
  return (
    <Navbar
      render={render}
      label={name}
      labels={{ open: "Open menu", close: "Close menu" }}
      brand={isValidElement(render) ? cloneElement(render, front, name) : <a {...front}>{name}</a>}
      items={items}
      end={
        <div className="flex items-center gap-1">
          <Button render={cloneElement(render, { href: signIn })} variant="plain" className="max-sm:hidden">
            Sign in
          </Button>
          <Button render={cloneElement(render, { href: start })}>Start for free</Button>
        </div>
      }
    />
  );
}
