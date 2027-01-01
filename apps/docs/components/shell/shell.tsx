"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SearchButton } from "@/components/site-search";
import { SiteThemeSwitch } from "@/components/site-theme";
import { Drawer } from "./drawer";
import { PieceNav } from "./piece-nav";

/** These fill or follow the whole window, so nothing of ours may stand beside or above them. */
const wholeWindow = ["/approach", "/sideways", "/reading-line"];

const link = "transition-colors hover:text-foreground";

/** The docs' header, and beside every page about the library, the menu of all of it. The composer needs the width. */
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const whole = wholeWindow.includes(path);
  const beside = !whole && path !== "/" && path !== "/composer";
  return (
    <>
      <a
        href="#content"
        className="fixed top-2 left-2 z-50 -translate-y-20 rounded-md bg-foreground px-4 py-2 text-sm text-background focus:translate-y-0"
      >
        Skip to the page
      </a>
      <header className={`${whole ? "" : "sticky top-0"} z-30 border-b border-rule bg-background`}>
        <div className="mx-auto flex h-14 w-full max-w-[88rem] items-center gap-4 px-6 text-sm sm:gap-6">
          <Drawer
            className={`-ml-1 cursor-pointer py-2 text-muted ${link} ${beside ? "lg:hidden" : whole ? "" : "sm:hidden"}`}
          />
          <Link href="/" className="text-[15px] font-medium tracking-tight">
            Anwyn
          </Link>
          <nav aria-label="Site" className="flex items-center gap-5 lg:gap-6 text-muted max-sm:hidden">
            <Link href="/start" className={link}>
              Get started
            </Link>
            <Link href="/components" className={link}>
              Components
            </Link>
            <Link href="/sections" className={link}>
              Sections
            </Link>
            <Link href="/templates" className={link}>
              Templates
            </Link>
            <Link href="/composer" className={`max-lg:hidden ${link}`}>
              Composer
            </Link>
            <Link href="/skills" className={`max-lg:hidden ${link}`}>
              AI skills
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-4 text-muted sm:gap-6">
            <SearchButton className="flex cursor-pointer items-center justify-between gap-6 rounded-lg border border-edge py-1.5 pr-2 pl-3 transition-colors hover:border-foreground/25 hover:text-foreground lg:w-56">
              Search
              <kbd className="rounded bg-code px-1.5 py-0.5 font-sans text-xs max-lg:hidden">Ctrl K</kbd>
            </SearchButton>
            <a href="https://github.com/surajpathakcs/anwyn" className={`max-lg:hidden ${link}`}>
              GitHub
            </a>
            <SiteThemeSwitch />
          </div>
        </div>
      </header>
      {/* One tree for both, so a page Next keeps for the way back isn't started again when the menu comes or goes. */}
      <div
        className={
          beside
            ? "mx-auto grid w-full max-w-[88rem] flex-1 lg:grid-cols-[15rem_minmax(0,1fr)]"
            : "flex flex-1 flex-col"
        }
      >
        {beside ? (
          <div
            data-nav-scroll
            className="sticky top-14 h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain py-8 pr-2 pl-3 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] focus-within:[scrollbar-color:var(--rule)_transparent] hover:[scrollbar-color:var(--rule)_transparent] max-lg:hidden"
          >
            <PieceNav />
          </div>
        ) : null}
        <div
          id="content"
          tabIndex={-1}
          className={`flex min-w-0 flex-col overflow-x-clip outline-none ${beside ? "" : "flex-1"}`}
        >
          {children}
        </div>
      </div>
      <SiteFooter />
    </>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto flex w-full max-w-[88rem] flex-wrap justify-between gap-x-8 gap-y-3 px-6 py-8 text-sm text-muted">
        <p>
          Built by{" "}
          <a href="https://www.surajpathak.com" className={`text-foreground ${link}`}>
            Suraj Pathak
          </a>
          . Free to use, in paid work too.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <Link href="/quality" className={link}>
            How it&apos;s checked, and what isn&apos;t yet
          </Link>
          <a href="https://www.surajpathak.com/privacy" className={link}>
            Privacy
          </a>
          <a href="https://github.com/surajpathakcs" className={link}>
            GitHub
          </a>
          <a href="https://x.com/surajpathakcs" className={link}>
            X
          </a>
        </div>
      </div>
    </footer>
  );
}
