"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { CommandMenu } from "anwyn/command-menu";
import "anwyn/command-menu.css";
import { Toaster } from "anwyn/toast";
import "anwyn/toast.css";
import { siteCommands } from "./commands";

const OpenSearch = createContext<() => void>(() => undefined);

/** Ctrl K on every page of the docs, and what lets a `SearchButton` open the same menu. */
export function SiteSearch({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const commands = useMemo(() => siteCommands((to) => router.push(to)), [router]);
  const show = useMemo(() => () => setOpen(true), []);

  return (
    <OpenSearch value={show}>
      {children}
      <CommandMenu commands={commands} open={open} onOpenChange={setOpen} />
      {/* A page needs one, and Toast's own page has one to play with. */}
      {path === "/toast" ? null : <Toaster />}
    </OpenSearch>
  );
}

export function SearchButton({ className, children }: { className: string; children: ReactNode }) {
  const show = useContext(OpenSearch);
  return (
    <button type="button" onClick={show} className={className}>
      {children}
    </button>
  );
}
