"use client";

import { Button } from "anwyn/button";
import { Input } from "anwyn/input";
import "anwyn/button.css";
import "anwyn/input.css";

const name = "Farland";
const lists = [
  { title: "Product", links: ["Invoices", "Reminders", "Payments", "Pricing"] },
  { title: "Company", links: ["About", "Journal", "Jobs", "Contact"] },
  { title: "Elsewhere", links: ["Instagram", "LinkedIn", "GitHub"] },
];

/** Add the address to your mailing list from here. Throw if it didn't work. */
async function join(form: FormData): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  console.info("Would add:", form.get("email"));
}

/** Links, a letter to sign up for, and the name running off the bottom of the page. */
export function Footer() {
  return (
    <footer className="@container overflow-hidden bg-background px-5 pt-16 text-foreground sm:px-8 sm:pt-24">
      <div className="grid gap-14 border-t border-border pt-10 lg:grid-cols-[1.2fr_2fr] lg:gap-24">
        <form action={join} className="max-w-sm">
          <p className="text-xl font-medium tracking-[-0.015em]">One letter a month</p>
          <p className="mt-1.5 text-muted-foreground">What we built, and what we got wrong.</p>
          <div className="mt-6 flex items-start gap-2">
            <Input label="Email" name="email" type="email" autoComplete="email" required className="flex-1" />
            <Button type="submit" className="h-14">
              Join
            </Button>
          </div>
        </form>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {lists.map(({ title, links }) => (
            <div key={title}>
              <p className="text-muted-foreground">{title}</p>
              <ul className="mt-4 space-y-2.5">
                {links.map((link) => (
                  <li key={link}>
                    <a href={`#${link.toLowerCase()}`} className="underline-offset-4 hover:underline">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-2 text-sm text-muted-foreground">
        <p>© 2026 {name} Ltd</p>
        <p className="flex gap-5">
          <a href="#privacy" className="hover:text-foreground">
            Privacy
          </a>
          <a href="#terms" className="hover:text-foreground">
            Terms
          </a>
        </p>
      </div>
      {/* 7 letters fill the page at 33cqi. For a longer name use less, for a shorter one more. */}
      <p
        aria-hidden="true"
        className="-mb-[0.2em] -ml-[0.06em] pt-4 text-[33cqi] leading-none font-medium tracking-[-0.065em] whitespace-nowrap select-none"
      >
        {name}
      </p>
    </footer>
  );
}
