"use client";

import { useState } from "react";
import { Avatar } from "anwyn/avatar";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { toast } from "anwyn/toast";
import "anwyn/avatar.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/toast.css";
import { api } from "./api";
import { DeleteAccount } from "./delete-account";
import { Devices } from "./devices";
import { useAccount } from "./session";
import { PageTitle, Part } from "./settings-frame";
import { SignInWays } from "./sign-in-ways";

export function Profile() {
  const { session, put, ask } = useAccount();
  const [name, setName] = useState(session?.user.name ?? "");
  const [message, setMessage] = useState("");
  const [round, setRound] = useState(0);
  /** Goes up when other devices have been signed out, so the list of them is fetched again. */
  const [devices, setDevices] = useState(0);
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
            <FormButton disabled={isSame} className="transition-opacity duration-300 disabled:opacity-40">
              Save
            </FormButton>
          </>
        )}
      </Form>

      <Part title="How you sign in" text="We'll email you whenever one of these changes.">
        <SignInWays user={user} onOthersOut={() => setDevices((n) => n + 1)} />
      </Part>
      <Part title="Where you're signed in" text="If you don't know one of these, sign it out.">
        <Devices key={devices} />
      </Part>
      <Part title="Delete your account" text="For good, and straight away. You'll see what goes before you decide.">
        <DeleteAccount />
      </Part>
    </>
  );
}
