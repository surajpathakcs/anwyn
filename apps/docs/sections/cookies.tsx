"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "anwyn/button";
import { Switch } from "anwyn/choice";
import "anwyn/button.css";
import "anwyn/choice.css";

const title = "Cookies";
const text = "We’d like to use a few, to see what works and what doesn’t. Until you say yes, none are set.";
const ourPolicy = "/privacy";
const needed = "The ones that keep you signed in are always on.";

// What can be said yes or no to. Change the words, or add your own.
const kinds = [
  { id: "analytics", name: "Statistics", why: "Which pages get read, and where people give up." },
  { id: "marketing", name: "Marketing", why: "Whether an advert of ours brought you here." },
] as const;
export type CookieKind = (typeof kinds)[number]["id"];

/** Your server can read it too: "analytics.marketing", or "none". Asked again after half a year. */
const NAME = "cookie-choice";
const HALF_A_YEAR = 60 * 60 * 24 * 182;

let isReopened = false;
const listeners = new Set<() => void>();
const tell = (): void => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The answer so far, or null if there isn't one. A browser that says no to tracking has answered already. */
function readChoice(): string | null {
  const saved = new RegExp(`(?:^|; )${NAME}=([\\w.-]+)`).exec(document.cookie)?.[1];
  if (saved) return saved;
  return (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ? "none" : null;
}
const isIn = (choice: string | null | undefined, kind: CookieKind): boolean =>
  choice?.split(".").includes(kind) ?? false;

function decide(allowed: readonly CookieKind[]): void {
  const before = readChoice();
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${NAME}=${allowed.join(".") || "none"}; Path=/; Max-Age=${HALF_A_YEAR}; SameSite=Lax${secure}`;
  isReopened = false;
  tell();
  // A script that has run can't be taken back, except by a page that never had it.
  if (kinds.some(({ id }) => isIn(before, id) && !allowed.includes(id))) location.reload();
}

/** Undefined on the server and in the first render, where nobody can know. */
const useChoice = (): string | null | undefined => useSyncExternalStore(subscribe, readChoice, () => undefined);

/** Whether the visitor has said yes to this kind. False until they have. */
export const useAllowed = (kind: CookieKind): boolean => isIn(useChoice(), kind);

/** Holds back what's in it, such as a script, until the visitor has said yes. */
export function Allowed({ to, children }: { to: CookieKind; children: ReactNode }) {
  return useAllowed(to) ? children : null;
}

/** For a link in your footer: people must be able to change their mind. */
export function openCookies(): void {
  isReopened = true;
  tell();
}

/** Asks once, with yes and no as easy as each other. Put it at the end of your layout. */
export function Cookies({ policy = ourPolicy }: { policy?: string }) {
  const choice = useChoice();
  const reopened = useSyncExternalStore(
    subscribe,
    () => isReopened,
    () => false,
  );
  const isShown = choice === null || reopened;
  const [isChoosing, setIsChoosing] = useState(false);
  const [picked, setPicked] = useState<readonly CookieKind[]>();
  const chosen = picked ?? kinds.map(({ id }) => id).filter((id) => isIn(choice, id));
  const box = useRef<HTMLElement>(null);

  // Whoever asked for it is taken to it, and back again.
  useEffect(() => {
    if (!reopened) return;
    const from = document.activeElement;
    box.current?.focus();
    return () => {
      if (from instanceof HTMLElement) from.focus({ preventScroll: true });
    };
  }, [reopened]);

  const answer = (allowed: readonly CookieKind[]): void => {
    decide(allowed);
    setPicked(undefined);
    setIsChoosing(false);
  };

  if (choice === undefined) return null;
  return (
    <section
      ref={box}
      tabIndex={-1}
      aria-label={title}
      data-shown={isShown || undefined}
      className="fixed inset-x-3 bottom-3 z-50 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl border border-border bg-background p-5 text-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.3)] outline-none transition-[opacity,translate,display] transition-discrete duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] not-data-shown:hidden not-data-shown:translate-y-6 not-data-shown:opacity-0 not-data-shown:duration-200 motion-reduce:transition-none sm:right-auto sm:bottom-5 sm:left-5 sm:w-104 sm:p-6 starting:translate-y-6 starting:opacity-0"
    >
      <h2 className="text-lg font-medium tracking-[-0.015em]">{title}</h2>
      <p className="mt-1.5 leading-relaxed text-pretty text-muted-foreground">
        {text}{" "}
        <a
          href={policy}
          className="text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
        >
          More about them
        </a>
      </p>
      <div
        inert={!isChoosing}
        className={`grid transition-[grid-template-rows,opacity] duration-380 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:transition-none ${
          isChoosing ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-5 space-y-5 border-t border-border pt-5">
            {kinds.map(({ id, name, why }) => (
              <Switch
                key={id}
                label={name}
                hint={why}
                checked={chosen.includes(id)}
                onChange={(event) =>
                  setPicked(event.target.checked ? [...chosen, id] : chosen.filter((other) => other !== id))
                }
              />
            ))}
            <p className="text-sm text-muted-foreground">{needed}</p>
          </div>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="soft" onClick={() => answer([])}>
          No, thanks
        </Button>
        <Button variant="soft" onClick={() => answer(kinds.map(({ id }) => id))}>
          Yes to all
        </Button>
        <Button
          variant={isChoosing ? "solid" : "plain"}
          aria-expanded={isChoosing}
          className="col-span-2"
          onClick={() => (isChoosing ? answer(chosen) : setIsChoosing(true))}
        >
          {isChoosing ? "Save my choice" : "Let me choose"}
        </Button>
      </div>
    </section>
  );
}
