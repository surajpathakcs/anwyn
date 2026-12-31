"use client";

import { useId, useState } from "react";
import { Dialog } from "anwyn/dialog";
import { Form, FormButton } from "anwyn/form";
import { Skeleton } from "anwyn/skeleton";
import { toast } from "anwyn/toast";
import "anwyn/dialog.css";
import "anwyn/form.css";
import "anwyn/skeleton.css";
import "anwyn/toast.css";
import { useAccount } from "@/account/session";
import { getReminder, saveReminder } from "./data";
import { Failed } from "./parts";
import { isPlan, useFailed } from "./use-failed";
import { useLoad } from "./use-load";

interface ReminderWordsProps {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

/** What a reminder says, to read and to change. */
export function ReminderWords({ open, onClose, onSaved }: ReminderWordsProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Your reminder"
      text="It goes out in your name, so make sure it sounds like you."
      className="[--anwyn-dialog-width:32rem]"
    >
      {open ? (
        <Words
          onSaved={() => {
            onClose();
            onSaved?.();
          }}
        />
      ) : null}
    </Dialog>
  );
}

function Words({ onSaved }: { onSaved: () => void }) {
  const { session, ask } = useAccount();
  const { data, failed, again } = useLoad(getReminder);
  const say = useFailed();
  const [message, setMessage] = useState<string>();
  const id = useId();
  if (failed && data === undefined) return <Failed again={again} />;
  return (
    <Skeleton loading={data === undefined} label="Loading your reminder">
      <Form
        // A new one when the words arrive, to start from them.
        key={data === undefined ? "waiting" : "ready"}
        labels={message ? { failed: message } : undefined}
        onSubmit={async (form) => {
          setMessage(undefined);
          const answer = await ask(() => saveReminder(String(form.get("words"))));
          if (answer.ok) {
            toast.done("Your reminder is saved");
            onSaved();
          } else if (answer.errors) return answer.errors;
          else {
            setMessage(answer.message);
            if (isPlan(answer)) say("Your reminder wasn’t saved", answer);
            throw new Error("Not saved");
          }
        }}
      >
        <div className="rounded-2xl border border-border p-5 leading-relaxed">
          <p className="text-muted-foreground">Hi, and their name,</p>
          <label htmlFor={id} className="sr-only">
            What it says
          </label>
          <textarea
            id={id}
            name="words"
            required
            rows={5}
            maxLength={2000}
            defaultValue={data ?? "Just a nudge about this invoice."}
            className="-mx-2 my-2 block field-sizing-content max-h-72 min-h-32 w-[calc(100%+1rem)] resize-none rounded-lg px-2 py-1 text-base leading-relaxed outline-offset-2 focus-visible:outline-2"
          />
          <p className="text-muted-foreground">{session?.user.name}</p>
        </div>
        <FormButton className="mt-5 w-full">Save it</FormButton>
      </Form>
    </Skeleton>
  );
}
