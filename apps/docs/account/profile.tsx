"use client";

import { useState } from "react";
import { Avatar } from "anwyn/avatar";
import { Button } from "anwyn/button";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { toast } from "anwyn/toast";
import "anwyn/avatar.css";
import "anwyn/button.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/toast.css";
import { api } from "./api";
import { DeleteAccount } from "./delete-account";
import { Devices } from "./devices";
import { useAccount } from "./session";
import { PageTitle, Part } from "./settings-frame";

export function Profile() {
  const { session, put, ask } = useAccount();
  const [name, setName] = useState(session?.user.name ?? "");
  const [message, setMessage] = useState("");
  const [round, setRound] = useState(0);
  if (!session) return null;
  const { user } = session;
  const isSame = name.trim() === user.name;

  return (
    <>
      <PageTitle text="How you appear to your team, and how you sign in.">Profile</PageTitle>
      <div className="mt-10 flex items-center gap-5">
        <Avatar name={name || user.email} className="text-[1.75rem]" />
        <div className="min-w-0">
          <p className="truncate text-lg tracking-[-0.015em]">{name || "Your name"}</p>
          <p className="truncate text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <Form
        key={round}
        className="mt-8 max-w-sm"
        aria-label="Your profile"
        labels={message ? { failed: message } : undefined}
        onSubmit={async () => {
          const answer = await ask(() => api.saveProfile({ name }));
          if (answer.ok) {
            put(answer.data);
            setName(answer.data.user.name);
            setRound((n) => n + 1);
            toast.done("Your name is saved");
          } else if (answer.errors) return answer.errors;
          else {
            setMessage(answer.message ?? "That wasn't saved. Try again.");
            throw new Error("Not saved");
          }
        }}
      >
        {({ errors }) => (
          <>
            <Input
              label="Your name"
              name="name"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              error={errors.name}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              readOnly
              value={user.email}
              hint="Your codes go here. To change it, write to us."
            />
            <FormButton disabled={isSame} className="transition-opacity duration-300 disabled:opacity-40">
              Save
            </FormButton>
          </>
        )}
      </Form>

      <Part
        title="Sign in without a code"
        text="A passkey uses your fingerprint, your face or this device's own lock. Nothing to type."
      >
        <Button
          variant="soft"
          onClick={async () => {
            const answer = await ask(() => api.addPasskey());
            if (answer.ok) toast.done("You can sign in with a passkey now");
            else toast.failed("No passkey was added", { text: answer.message });
          }}
        >
          Add a passkey
        </Button>
      </Part>
      <Part title="Where you're signed in" text="If you don't know one of these, sign it out.">
        <Devices />
      </Part>
      <Part title="Delete your account" text="For good, and straight away. You'll see what goes before you decide.">
        <DeleteAccount />
      </Part>
    </>
  );
}
