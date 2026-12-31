import type { Command } from "anwyn/command-menu";
import { toast } from "anwyn/toast";
import type { Result, Role } from "@/account/types";
import { base as account } from "@/account/base";
import { home, invoices, settings } from "./base";
import { setExamples } from "./data";
import { setup, work } from "./nav";

interface Doing {
  /** So that nobody is offered what they can't do. */
  role: Role | undefined;
  go: (to: string) => void;
  signOut: () => void;
  /** Draws the page afresh, once what it shows has changed under it. */
  refresh: () => void;
  ask: <T>(call: () => Promise<Result<T>>) => Promise<Result<T>>;
}

/** What Ctrl K finds: every page, and what people do most. */
export function commandsFor({ role, go, signOut, refresh, ask }: Doing): Command[] {
  const to = (id: string, label: string, href: string, keywords: string): Command => ({
    id,
    label,
    keywords,
    group: "Do",
    onSelect: () => go(href),
  });
  return [
    ...[...work, ...setup].map(({ id, label, href, icon }) => ({
      id,
      label,
      icon,
      group: "Go to",
      onSelect: () => go(href),
    })),
    to("new", "Write an invoice", `${invoices}/new`, "new create add bill"),
    to("late", "See who is late", `${invoices}?status=late`, "overdue owed remind chase"),
    to("words", "Change the reminder", `${invoices}?reminder`, "words text email"),
    ...(role === "member" ? [] : [to("invite", "Invite someone", `${settings}/team`, "add colleague member people")]),
    ...(role === "owner" ? [to("plan", "Change plan", `${account}/plans`, "upgrade price billing")] : []),
    {
      id: "examples",
      label: "Take the examples away",
      keywords: "clear delete sample demo",
      group: "Do",
      onSelect: async () => {
        const answer = await ask(() => setExamples(false));
        if (!answer.ok) return void toast.failed("They’re still here", { text: answer.message });
        toast.done("The examples are gone");
        refresh();
      },
    },
    to("site", "Back to the site", home, "home website"),
    { id: "out", label: "Sign out", group: "Do", keywords: "leave log out", onSelect: signOut },
  ];
}
