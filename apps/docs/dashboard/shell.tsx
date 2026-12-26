"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar } from "anwyn/avatar";
import { CommandMenu, type Command } from "anwyn/command-menu";
import { Confirmer } from "anwyn/confirm";
import { Sidebar } from "anwyn/sidebar";
import { toast, Toaster } from "anwyn/toast";
import "anwyn/avatar.css";
import "anwyn/command-menu.css";
import "anwyn/confirm.css";
import "anwyn/sidebar.css";
import "anwyn/toast.css";
import { base } from "./base";
import { company, pretend } from "./data";

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d={d} strokeLinejoin="round" />
  </svg>
);

const pages = [
  { id: "overview", label: "Overview", href: base, icon: icon("M2.5 13.5h11M4 11V7.500M8 11V3M12 11V5.500") },
  {
    id: "customers",
    label: "Customers",
    href: `${base}/customers`,
    icon: icon(
      "M8 8a2.750 2.750 0 1 0 0-5.500A2.750 2.750 0 0 0 8 8ZM3 13.500c.5-2.500 2.500-3.500 5-3.500s4.500 1 5 3.500",
    ),
  },
  {
    id: "settings",
    label: "Settings",
    href: `${base}/settings`,
    icon: icon(
      "M2 5h6.500M12.500 5H14M2 11h1.500M7.500 11H14M10.500 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5.500 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    ),
  },
];

/** The menu at the side, the search box, and the place for messages. It stays while the pages change. */
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [searching, setSearching] = useState(false);
  const [down, setDown] = useState(false);

  const commands: Command[] = [
    ...pages.map(({ id, label, href, icon }) => ({
      id,
      label,
      icon,
      group: "Go to",
      onSelect: () => router.push(href),
    })),
    {
      id: "add",
      label: "Add a customer",
      group: "Do",
      keywords: "new create",
      onSelect: () => router.push(`${base}/customers?add`),
    },
    {
      id: "invite",
      label: "Invite someone to the team",
      group: "Do",
      keywords: "new member people",
      onSelect: () => router.push(`${base}/settings#team`),
    },
    {
      id: "down",
      label: down ? "Bring the server back" : "Pretend the server is down",
      group: "Try",
      keywords: "error fail offline",
      onSelect: () => {
        pretend.down = !down;
        setDown(!down);
        toast(down ? "The server is back" : "Nothing will load or save now", {
          text: down ? undefined : "Open a page or change something, then bring it back from here.",
        });
      },
    },
  ];

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground md:flex-row">
      <Sidebar
        as={Link}
        className="[--anwyn-sidebar-ground:color-mix(in_oklab,var(--foreground)_3%,var(--background))]"
        remember="dashboard-menu"
        brand={company.name}
        brandSmall={<span className="font-semibold">{company.name[0]}</span>}
        groups={[
          {
            items: [
              {
                id: "search",
                label: "Search",
                icon: icon("M7 11.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM10.500 10.500l3 3"),
                badge: "Ctrl K",
                onSelect: () => setSearching(true),
              },
            ],
          },
          { items: pages.map((page) => ({ ...page, current: path === page.href })) },
        ]}
        end={
          <div className="flex items-center gap-3">
            <Avatar name={company.owner} />
            <span className="grid leading-tight">
              <span>{company.owner}</span>
              <span className="text-xs text-muted-foreground">{company.email}</span>
            </span>
          </div>
        }
      />
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-24 sm:px-10 md:pt-10">{children}</div>
      </main>
      <CommandMenu
        commands={commands}
        open={searching}
        onOpenChange={setSearching}
        placeholder="Go somewhere, or do something"
      />
      <Confirmer />
      <Toaster />
    </div>
  );
}
