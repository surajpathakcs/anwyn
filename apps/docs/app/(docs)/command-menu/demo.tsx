"use client";

import { useSyncExternalStore } from "react";
import { SearchButton } from "@/components/site-search";

const never = () => () => undefined;
const useIsMac = () =>
  useSyncExternalStore(
    never,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );

/** Opens the menu that every page of these docs has. */
export function CommandMenuDemo() {
  const mac = useIsMac();
  return (
    <div className="mt-12 grid h-80 place-items-center rounded-3xl bg-code px-5">
      <SearchButton className="flex h-14 w-full max-w-sm cursor-pointer items-center justify-between rounded-2xl border border-rule bg-background pr-3 pl-5 text-left text-muted focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground">
        Search Anwyn
        <kbd className="rounded-lg bg-code px-2.5 py-1.5 font-sans text-sm">{mac ? "⌘ K" : "Ctrl K"}</kbd>
      </SearchButton>
    </div>
  );
}
