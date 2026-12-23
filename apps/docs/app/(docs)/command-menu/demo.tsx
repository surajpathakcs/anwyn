"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { CommandMenu, type Command } from "anwyn/command-menu";
import "anwyn/command-menu.css";
import { toast, Toaster } from "anwyn/toast";
import "anwyn/toast.css";
import { pieces } from "@/content/pieces";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);
const link = (
  <Icon>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Icon>
);
const box = (
  <Icon>
    <path d="m12 3.5 7.5 4.25v8.5L12 20.5l-7.5-4.25v-8.5zM4.5 7.75 12 12l7.5-4.25M12 12v8.5" />
  </Icon>
);
const up = (
  <Icon>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
const copy = (
  <Icon>
    <path d="M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9" />
  </Icon>
);

const say = (text: string, done: string) =>
  void navigator.clipboard.writeText(text).then(
    () => toast.done(done),
    () => toast.failed("Your browser wouldn't let me copy that"),
  );
const never = () => () => undefined;
const useIsMac = () =>
  useSyncExternalStore(
    never,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );

/** Finds its way round these docs. */
export function CommandMenuDemo() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const mac = useIsMac();

  const commands = useMemo<Command[]>(
    () => [
      {
        id: "copy-link",
        label: "Copy link to this page",
        group: "This page",
        keywords: "share url address",
        icon: link,
        onSelect: () => say(window.location.href, "Link copied"),
      },
      {
        id: "install",
        label: "Copy the install command",
        group: "This page",
        keywords: "npm package terminal",
        icon: copy,
        onSelect: () => say("npm i anwyn", "Copied npm i anwyn"),
      },
      {
        id: "top",
        label: "Back to the top",
        group: "This page",
        keywords: "scroll up start",
        icon: up,
        onSelect: () => window.scrollTo({ top: 0, behavior: "smooth" }),
      },
      ...pieces.map(({ slug, name, blurb }) => ({
        id: slug,
        label: name,
        group: "Components",
        keywords: blurb,
        icon: box,
        onSelect: () => router.push(`/${slug}`),
      })),
    ],
    [router],
  );

  return (
    <div className="mt-12 grid h-80 place-items-center rounded-3xl bg-code px-5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-14 w-full max-w-sm cursor-pointer items-center justify-between rounded-2xl border border-rule bg-background pr-3 pl-5 text-left text-muted focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground"
      >
        Search Anwyn
        <kbd className="rounded-lg bg-code px-2.5 py-1.5 font-sans text-sm">{mac ? "⌘ K" : "Ctrl K"}</kbd>
      </button>
      <CommandMenu commands={commands} open={open} onOpenChange={setOpen} />
      <Toaster />
    </div>
  );
}
