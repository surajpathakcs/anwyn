"use client";

import { useState } from "react";
import { Button } from "anwyn/button";
import { Dialog } from "anwyn/dialog";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/dialog.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/toast.css";
import { api } from "./api";
import { CodeStep } from "./code-step";
import { useAccount } from "./session";
import { rise } from "./stage";
import type { User } from "./types";

interface ChangeEmailProps {
  open: boolean;
  user: User;
  onClose: () => void;
}

/** Moves the account to another address, once they've shown that they can read what's sent there. */
export function ChangeEmail({ open, user, onClose }: ChangeEmailProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Change your email"
      text="Codes, invoices and invites will go to the new address. We'll tell the old one."
    >
      {open ? <Steps user={user} onClose={onClose} /> : null}
    </Dialog>
  );
}

function Steps({ user, onClose }: Omit<ChangeEmailProps, "open">) {
  const { put, ask } = useAccount();
  const [email, setEmail] = useState("");
  /** Seconds until another code, once one has been sent. */
  const [again, setAgain] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const wanted = email.trim();

  if (again !== null) {
    return (
      <div key="code" className={rise}>
        <p className="mb-5 leading-7">
          We&apos;ve written to <span className="font-medium break-words">{wanted}</span>. Type the code from that
          email.
        </p>
        <CodeStep
          email={wanted}
          again={again}
          check={(code) => api.changeEmail({ email: wanted, code })}
          send={() => api.sendEmailChange({ email: wanted })}
          onDone={(session) => {
            put(session);
            toast.done("Your email is changed", { text: `It's ${session.user.email} from now on.` });
            onClose();
          }}
        />
        <Button variant="plain" className="mt-2 w-full" onClick={() => setAgain(null)}>
          Use another address
        </Button>
      </div>
    );
  }
  return (
    <Form
      key="email"
      method="post"
      aria-label="Your new address"
      labels={message ? { failed: message } : undefined}
      onSubmit={async () => {
        const answer = await ask(() => api.sendEmailChange({ email: wanted }));
        if (answer.ok) setAgain(answer.data.again);
        else if (answer.errors) return answer.errors;
        else {
          setMessage(answer.message ?? "The code couldn't be sent. Try again.");
          throw new Error("Not sent");
        }
      }}
    >
      {({ errors }) => (
        <>
          <Input
            label="New email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            hint={`Now it's ${user.email}`}
            error={errors.email}
          />
          <FormButton>Send a code there</FormButton>
        </>
      )}
    </Form>
  );
}
