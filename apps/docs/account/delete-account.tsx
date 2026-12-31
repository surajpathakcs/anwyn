"use client";

import { useState } from "react";
import Link from "next/link";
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
import { base, product } from "./base";
import { useAccount } from "./session";
import { rise } from "./stage";

const goes = ["Your name, email and settings", "Your sign-in on every device"];

export function DeleteAccount() {
  const { session, put, ask } = useAccount();
  const [open, setOpen] = useState(false);
  const [isGone, setIsGone] = useState(false);
  /** The others in the company, and whether one of them owns it too. */
  const [others, setOthers] = useState({ count: 0, isOwned: false });
  const [message, setMessage] = useState("");
  if (!session) return null;
  const { user, company, role } = session;
  const isOwner = role === "owner";
  /** Nobody would be left to look after the others, so the server refuses. */
  const isNeeded = isOwner && others.count > 0 && !others.isOwned;
  /** It's theirs alone, so it goes with them. */
  const isAlone = isOwner && others.count === 0 && company !== null;
  const team = company?.name ?? "your team";

  async function start() {
    if (isOwner) {
      const answer = await ask(() => api.getTeam());
      if (!answer.ok) {
        toast.failed("We couldn't look at your team", { text: answer.message });
        return;
      }
      const rest = answer.data.members.filter(({ id }) => id !== user.id);
      setOthers({ count: rest.length, isOwned: rest.some((member) => member.role === "owner") });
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
        title={
          isGone ? "Goodbye, and thank you" : isNeeded ? "Make someone else an owner first" : "Delete your account?"
        }
        text={isGone ? `Your account is gone. If you ever come back to ${product.name}, you're welcome.` : undefined}
      >
        {isGone ? (
          <div className={rise}>
            <Button className="w-full" onClick={close}>
              Close
            </Button>
          </div>
        ) : isNeeded ? (
          <>
            <p className="leading-7">
              {team} has {others.count === 1 ? "one other person" : `${String(others.count)} other people`}, and
              you&apos;re its only owner. On the Team page, make {others.count === 1 ? "them" : "one of them"} an owner,
              then come back here. {team} and its plan stay with them.
            </p>
            <div className="mt-8 flex flex-wrap justify-end gap-3">
              <Button variant="soft" onClick={close}>
                Not now
              </Button>
              <Button as={Link} href={`${base}/settings/team`}>
                Go to your team
              </Button>
            </div>
          </>
        ) : open ? (
          <>
            <dl className="mb-6 grid gap-5 leading-7">
              <div>
                <dt className="font-medium">What goes</dt>
                <dd className="text-muted-foreground">
                  <ul>
                    {[...goes, ...(isAlone ? [`${team}, its invoices and its plan`] : [])].map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="font-medium">What stays</dt>
                <dd className="text-muted-foreground">
                  {isAlone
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
