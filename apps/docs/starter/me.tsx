"use client";

import { useRouter } from "next/navigation";
import { Avatar } from "anwyn/avatar";
import { Menu } from "anwyn/menu";
import "anwyn/avatar.css";
import "anwyn/menu.css";
import type { Session } from "@/account/types";
import { home, settings } from "./base";

/** Who is signed in, at the foot of the menu, and the way out. */
export function Me({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const router = useRouter();
  const name = session.user.name || session.user.email;
  return (
    <Menu
      label="Your account"
      trigger={
        <button
          type="button"
          className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl text-start outline-offset-2"
        >
          <Avatar name={name} aria-hidden="true" />
          <span className="grid min-w-0 leading-tight">
            <span className="truncate">{name}</span>
            <span className="truncate text-xs text-muted-foreground">{session.company?.name}</span>
          </span>
        </button>
      }
      items={[
        { id: "profile", label: "Your profile", onSelect: () => router.push(settings) },
        { id: "site", label: "Back to the site", onSelect: () => router.push(home) },
        { type: "separator" },
        { id: "out", label: "Sign out", onSelect: onSignOut },
      ]}
    />
  );
}
