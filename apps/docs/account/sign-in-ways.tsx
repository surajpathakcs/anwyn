"use client";

import { useState, type ReactNode } from "react";
import { Button } from "anwyn/button";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/toast.css";
import { api } from "./api";
import { ways } from "./base";
import { ChangeEmail } from "./change-email";
import { ChangePassword } from "./change-password";
import { Passkeys } from "./passkeys";
import { useAccount } from "./session";
import type { User } from "./types";

interface WayProps {
  name: string;
  text: ReactNode;
  children: ReactNode;
  below?: ReactNode;
}
function Way({ name, text, children, below }: WayProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-40">
        <h3>{name}</h3>
        <p className="mt-0.5 text-sm leading-6 break-words text-muted-foreground">{text}</p>
      </div>
      {children}
      {below ? <div className="w-full empty:hidden">{below}</div> : null}
    </li>
  );
}

/** Each way someone can get in, and the button that changes it. Only those switched on in `base.ts`. */
export function SignInWays({ user, onOthersOut }: { user: User; onOthersOut: () => void }) {
  const { ask } = useAccount();
  const [open, setOpen] = useState<"email" | "password" | null>(null);
  const [passkeys, setPasskeys] = useState(0);
  const close = () => setOpen(null);
  const { email, hasPassword = false } = user;

  return (
    <>
      <ul>
        <Way name="Email" text={email}>
          <Button variant="soft" onClick={() => setOpen("email")}>
            Change<span className="sr-only"> your email</span>
          </Button>
        </Way>
        {ways.password ? (
          <Way
            name="Password"
            text={
              hasPassword ? "You have one. Codes by email work too." : "You don't have one, and you don't need one."
            }
          >
            <Button variant="soft" onClick={() => setOpen("password")}>
              {hasPassword ? "Change" : "Choose one"}
              <span className="sr-only">{hasPassword ? " your password" : " as your password"}</span>
            </Button>
          </Way>
        ) : null}
        {ways.passkey ? (
          <Way
            name="Passkey"
            text="Your fingerprint, your face or this device's own lock. Nothing to type."
            below={<Passkeys key={passkeys} />}
          >
            <Button
              variant="soft"
              onClick={async () => {
                const answer = await ask(() => api.addPasskey());
                if (answer.ok) {
                  setPasskeys((n) => n + 1);
                  toast.done("You can sign in with a passkey now");
                } else toast.failed("No passkey was added", { text: answer.message });
              }}
            >
              Add a passkey
            </Button>
          </Way>
        ) : null}
      </ul>
      <ChangeEmail open={open === "email"} user={user} onClose={close} />
      {ways.password ? (
        <ChangePassword open={open === "password"} user={user} onClose={close} onOthersOut={onOthersOut} />
      ) : null}
    </>
  );
}
