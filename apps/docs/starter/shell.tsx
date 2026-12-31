"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CommandMenu } from "anwyn/command-menu";
import { Confirmer } from "anwyn/confirm";
import { Sidebar } from "anwyn/sidebar";
import { toast, Toaster } from "anwyn/toast";
import "anwyn/command-menu.css";
import "anwyn/confirm.css";
import "anwyn/sidebar.css";
import "anwyn/toast.css";
import { api } from "@/account/api";
import { base as account, product } from "@/account/base";
import { signInFor } from "@/account/next";
import { useAccount } from "@/account/session";
import { Feedback } from "@/sections/feedback";
import { Help } from "@/sections/help";
import { helpEmail, home } from "./base";
import { commandsFor } from "./commands";
import { help } from "./content";
import { askHelp, sendFeedback } from "./data";
import { Me } from "./me";
import { searchIcon, setup, work, type Page } from "./nav";
import { PlanNotice } from "./plan-notice";

/**
 * What is around every page of the app, and stays while they change: the menu, the search box, help and messages. It
 * sends away whoever has no business here. That is a courtesy and not a lock: your server decides what anyone gets.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { session, put, ask } = useAccount();
  const path = usePathname();
  const router = useRouter();
  const [isSearching, setSearching] = useState(false);
  const [isLeaving, setLeaving] = useState(false);
  const [round, setRound] = useState(0);

  const elsewhere =
    session === null ? (isLeaving ? home : account) : session && !session.company ? `${account}/welcome` : null;
  useEffect(() => {
    if (!elsewhere) return;
    // They were after this page, so signing in brings them back to it.
    router.replace(elsewhere === account ? signInFor(window.location.pathname + window.location.search) : elsewhere);
  }, [elsewhere, router]);

  async function signOut(): Promise<void> {
    const answer = await ask(() => api.signOut());
    if (answer.ok || answer.reason === "signed-out") {
      setLeaving(true);
      put(null);
    } else toast.failed("You’re still signed in", { text: answer.message });
  }

  const commands = commandsFor({
    role: session?.role,
    go: (to) => router.push(to),
    signOut: () => void signOut(),
    refresh: () => setRound((n) => n + 1),
    ask,
  });
  const isIn = Boolean(session?.company);
  const items = (pages: Page[]) => pages.map((page) => ({ ...page, current: path === page.href }));
  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground md:flex-row">
      <a
        href="#content"
        className="fixed top-3 left-3 z-50 -translate-y-20 rounded-full bg-foreground px-5 py-3 text-background focus:translate-y-0"
      >
        Skip to the page
      </a>
      <Sidebar
        as={Link}
        className="[--anwyn-sidebar-ground:color-mix(in_oklab,var(--foreground)_3%,var(--background))] max-md:flex max-md:h-14! max-md:items-center max-md:self-stretch max-md:border-b max-md:border-border max-md:bg-background max-md:px-2"
        remember="starter-menu"
        brand={<span className="text-lg font-medium tracking-[-0.03em]">{product.name}</span>}
        brandSmall={<span className="text-lg font-medium">{product.name[0]}</span>}
        groups={[
          {
            items: [
              {
                id: "search",
                label: "Search",
                icon: searchIcon,
                badge: "Ctrl K",
                onSelect: () => setSearching(true),
              },
            ],
          },
          { items: items(work) },
          { title: "Settings", items: items(setup) },
        ]}
        end={session?.company ? <Me session={session} onSignOut={() => void signOut()} /> : null}
      />
      {/* On a phone the menu is a bar with a button in it, and the name goes in its middle. */}
      <p className="pointer-events-none fixed inset-x-0 top-0 z-20 grid h-14 place-items-center text-lg font-medium tracking-[-0.03em] md:hidden">
        {product.name}
      </p>
      <main id="content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
        <div className="mx-auto w-full max-w-5xl flex-1 px-5 pt-6 pb-16 sm:px-10 md:pt-12">
          {isIn ? <PlanNotice /> : null}
          <Fragment key={round}>{children}</Fragment>
        </div>
        {session?.company ? (
          <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-5 pb-24 text-muted-foreground sm:px-10 md:pb-8">
            <p>Is something missing, or not right?</p>
            <Feedback onSend={sendFeedback} email={session.user.email} />
          </footer>
        ) : null}
      </main>
      <CommandMenu
        commands={isIn ? commands : []}
        open={isSearching}
        onOpenChange={setSearching}
        placeholder="Go somewhere, or do something"
      />
      {isIn ? <Help {...help} ask={askHelp} email={helpEmail} /> : null}
      <Confirmer />
      <Toaster place="bottom" />
    </div>
  );
}
