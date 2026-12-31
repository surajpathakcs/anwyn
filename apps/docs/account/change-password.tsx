"use client";

import { useState } from "react";
import { Dialog } from "anwyn/dialog";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { toast } from "anwyn/toast";
import "anwyn/dialog.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/toast.css";
import { api } from "./api";
import { passwordProblem } from "./password";
import { NewPassword, Username } from "./password-field";
import { quiet } from "./password-step";
import { useAccount } from "./session";
import type { User } from "./types";

interface ChangePasswordProps {
  open: boolean;
  user: User;
  onClose: () => void;
  /** Their other devices have been signed out. */
  onOthersOut: () => void;
}

/** Someone's first password, or another in its place. */
export function ChangePassword({ open, user, onClose, onOthersOut }: ChangePasswordProps) {
  const { hasPassword } = user;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={hasPassword ? "Change your password" : "Choose a password"}
      text={
        hasPassword
          ? "It signs out your other devices."
          : "For when email is out of reach. Codes go on working as they do now."
      }
    >
      {open ? <Fields user={user} onClose={onClose} onOthersOut={onOthersOut} /> : null}
    </Dialog>
  );
}

function Fields({ user, onClose, onOthersOut }: Omit<ChangePasswordProps, "open">) {
  const { put, ask } = useAccount();
  const [message, setMessage] = useState("");
  const [isSending, setSending] = useState(false);
  // As it was when the dialog opened: saving gives them one, and the fields shouldn't change as it leaves.
  const [hasPassword] = useState(user.hasPassword ?? false);
  const { email } = user;

  const sendLink = async () => {
    setSending(true);
    const answer = await ask(() => api.sendReset({ email }));
    setSending(false);
    if (answer.ok) {
      toast.done("Look in your email", { text: `The link we sent to ${email} works for half an hour.` });
      onClose();
    } else toast.failed("The link wasn't sent", { text: answer.message });
  };

  return (
    <Form
      method="post"
      aria-label="Your password"
      labels={message ? { failed: message } : undefined}
      check={(data) => ({ password: passwordProblem(String(data.get("password")), email) ?? undefined })}
      onSubmit={async (data) => {
        const password = String(data.get("password"));
        const current = hasPassword ? String(data.get("current")) : undefined;
        const answer = await ask(() => api.savePassword({ current, password }));
        if (answer.ok) {
          put(answer.data);
          if (hasPassword) {
            onOthersOut();
            toast.done("Your password is changed", { text: "Your other devices are signed out." });
          } else toast.done("You can sign in with your password now");
          onClose();
        } else if (answer.errors) return answer.errors;
        else {
          setMessage(answer.message ?? "Your password wasn't saved. Try again.");
          throw new Error("Not saved");
        }
      }}
    >
      {({ errors }) => (
        <>
          <Username email={email} />
          {hasPassword ? (
            <div>
              <Input
                label="Password now"
                name="current"
                type="password"
                autoComplete="current-password"
                required
                error={errors.current}
              />
              <button
                type="button"
                className={`${quiet} -mx-1 text-sm`}
                disabled={isSending}
                onClick={() => void sendLink()}
              >
                {isSending ? "Sending you a link" : "I've forgotten it"}
              </button>
            </div>
          ) : null}
          <NewPassword email={email} error={errors.password} />
          <FormButton>Save password</FormButton>
        </>
      )}
    </Form>
  );
}
