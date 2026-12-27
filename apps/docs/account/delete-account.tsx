"use client";

import { useState } from "react";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import { Dialog } from "anwyn/dialog";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import "anwyn/alert.css";
import "anwyn/button.css";
import "anwyn/dialog.css";
import "anwyn/form.css";
import "anwyn/input.css";
import { api } from "./api";
import { product } from "./base";
import { useAccount } from "./session";
import { rise } from "./stage";

const goes = ["Your name, email and settings", "Your sign-in on every device"];

export function DeleteAccount() {
  const { session, put, ask } = useAccount();
  const [open, setOpen] = useState(false);
  const [isGone, setIsGone] = useState(false);
  /** Others who would be left without an owner. */
  const [others, setOthers] = useState(0);
  const [message, setMessage] = useState("");
  if (!session) return null;
  const { user, company, role } = session;
  const isOwner = role === "owner";
  const team = company?.name ?? "your team";

  async function start() {
    if (isOwner) {
      const answer = await ask(() => api.getTeam());
      setOthers(answer.ok ? answer.data.members.length - 1 : 0);
    }
    setOpen(true);
  }
  // Until they close it they still see where they were. After that there's nobody signed in.
  const close = () => (isGone ? put(null) : setOpen(false));

  return (
    <>
      <Button variant="soft" onClick={start}>
        Delete my account
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={isGone ? "Goodbye, and thank you" : "Delete your account?"}
        text={isGone ? `Your account is gone. If you ever come back to ${product.name}, you're welcome.` : undefined}
      >
        {isGone ? (
          <div className={rise}>
            <Button className="w-full" onClick={close}>
              Close
            </Button>
          </div>
        ) : open ? (
          <>
            {others > 0 ? (
              <Alert tone="warn" className="mb-6" title={`${team} goes too`}>
                You own it, so {others === 1 ? "one other person loses" : `${String(others)} other people lose`} their
                place and their work. To keep it, write to us first and we&apos;ll hand it to someone else.
              </Alert>
            ) : null}
            <dl className="mb-6 grid gap-5 leading-7">
              <div>
                <dt className="font-medium">What goes</dt>
                <dd className="text-muted-foreground">
                  <ul>
                    {[...goes, ...(isOwner ? [`${team}, its projects and its plan`] : [])].map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="font-medium">What stays</dt>
                <dd className="text-muted-foreground">
                  {isOwner
                    ? "Paid invoices, which we have to keep by law"
                    : `Your work in ${team}, without your name on it`}
                </dd>
              </div>
            </dl>
            <Form
              labels={message ? { failed: message } : undefined}
              onSubmit={async (data) => {
                const answer = await ask(() => api.deleteAccount({ email: String(data.get("email")) }));
                if (answer.ok) setIsGone(true);
                else if (answer.errors) return answer.errors;
                else {
                  setMessage(answer.message ?? "Nothing was deleted. Try again.");
                  throw new Error("Not deleted");
                }
              }}
            >
              {({ errors }) => (
                <>
                  <Input
                    label="Type your email to confirm"
                    name="email"
                    type="email"
                    autoComplete="off"
                    required
                    hint={user.email}
                    error={errors.email}
                  />
                  <FormButton>Delete it for good</FormButton>
                </>
              )}
            </Form>
          </>
        ) : null}
      </Dialog>
    </>
  );
}
