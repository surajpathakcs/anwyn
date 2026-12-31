"use client";

import { useState, type SyntheticEvent } from "react";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import { RadioCards } from "anwyn/choice";
import { TagField } from "anwyn/tag-field";
import { toast } from "anwyn/toast";
import "anwyn/alert.css";
import "anwyn/button.css";
import "anwyn/choice.css";
import "anwyn/tag-field.css";
import "anwyn/toast.css";
import { api } from "./api";
import { roles } from "./plans";
import { isLost, useAccount } from "./session";
import type { Role } from "./types";

const choices = roles
  .filter(({ id }) => id !== "owner")
  .map(({ id, name, can }) => ({ value: id, label: name, hint: can }));

/** Asks several people at once. Whoever couldn't be asked stays in the field, with the reason. */
export function InvitePeople({ onSent }: { onSent: () => void }) {
  const { ask } = useAccount();
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<Role>("member");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const left = emails.filter((email) => reasons[email.toLowerCase()]);

  async function send(event: SyntheticEvent) {
    event.preventDefault();
    if (isBusy) return;
    if (emails.length === 0) {
      setError("Add at least one address");
      return;
    }
    setIsBusy(true);
    setMessage("");
    const answer = await ask(() => api.invite({ emails, role }));
    setIsBusy(false);
    const wrong = answer.ok ? {} : (answer.errors ?? {});
    if (!answer.ok && !answer.errors) {
      const unsure = "We didn't hear back, so some may have been sent. The list shows who has one.";
      setMessage(isLost(answer) ? unsure : (answer.message ?? "That didn't work. Try again."));
      // Some may have gone before it went wrong.
      onSent();
      return;
    }
    const bad = emails.filter((email) => wrong[email.toLowerCase()]);
    const sent = emails.length - bad.length;
    setReasons(wrong);
    setEmails(bad);
    if (sent > 0) {
      toast.done(sent === 1 ? "Your invite is on its way" : `${String(sent)} invites are on their way`);
      onSent();
    }
  }

  return (
    <form onSubmit={send} noValidate className="grid gap-5">
      <TagField
        label="Their email addresses"
        value={emails}
        onValueChange={(next) => {
          setEmails(next);
          setError(null);
        }}
        inputMode="email"
        autoComplete="off"
        separators={[",", " ", ";"]}
        hint="Paste as many as you like"
        error={error}
      />
      {left.length > 0 ? (
        <Alert tone="warn" title={left.length === 1 ? "One wasn't sent" : `${String(left.length)} weren't sent`}>
          <ul>
            {left.map((email) => (
              <li key={email} className="break-words">
                <span className="font-medium">{email}</span> {reasons[email.toLowerCase()]}
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      <RadioCards
        label="What they can do"
        value={role}
        onValueChange={(next) => setRole(next as Role)}
        options={choices}
      />
      {message ? <Alert tone="bad">{message}</Alert> : null}
      <div>
        <Button type="submit" status={isBusy ? "busy" : "idle"}>
          {emails.length > 1 ? `Send ${String(emails.length)} invites` : "Send the invite"}
        </Button>
      </div>
    </form>
  );
}
