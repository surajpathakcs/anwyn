"use client";

import { useState } from "react";
import { Button } from "anwyn/button";
import { Form, FormButton, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import { Popover } from "anwyn/popover";
import "anwyn/button.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/popover.css";
import type { Send } from "./answer";

const kinds = [
  { name: "Problem", ask: "What went wrong, and what did you expect?" },
  { name: "Idea", ask: "What would make this better?" },
  { name: "Praise", ask: "What do you like?" },
];

export interface FeedbackNote {
  kind: string;
  message: string;
  /** Empty if they didn't leave one. */
  email: string;
  /** Where they were when they wrote it: "/settings/team". */
  page: string;
}

/**
 * A button for your header or menu, and a note that takes ten seconds to write. What's typed is still there if it's
 * closed halfway. Give it `email` if they're signed in, and it won't ask.
 */
export function Feedback({ onSend, email }: { onSend: Send<FeedbackNote>; email?: string }) {
  const [kind, setKind] = useState(kinds[0]);
  const [round, setRound] = useState(0); // each opening is a new form, even right after a thank you
  const [why, setWhy] = useState<string>();

  async function send(data: FormData): Promise<Errors | void> {
    setWhy(undefined);
    const answer = await onSend({
      kind: kind.name,
      message: String(data.get("message") ?? "").trim(),
      email: email ?? String(data.get("email") ?? "").trim(),
      page: location.pathname,
    });
    if (answer?.errors) return answer.errors;
    if (answer?.message) {
      setWhy(answer.message);
      throw new Error(answer.message);
    }
  }

  return (
    <Popover
      align="end"
      onOpenChange={(isOpen) => isOpen && setRound((n) => n + 1)}
      label="Send feedback"
      className="w-88 p-5"
      content={(close) => (
        <Form
          key={round}
          onSubmit={send}
          remember="feedback"
          labels={{ failed: why ?? "That didn’t go through. Please try again." }}
          sent={
            <div className="py-6 text-center">
              <p className="text-xl font-medium tracking-[-0.02em]">Thank you</p>
              <p className="mt-1.5 text-pretty text-muted-foreground">A person reads every one of these.</p>
              <Button variant="soft" className="mt-6" onClick={close}>
                Close
              </Button>
            </div>
          }
        >
          {({ errors }) => (
            <div className="space-y-3">
              <fieldset>
                <legend className="sr-only">What is it about?</legend>
                <div className="grid grid-cols-3 rounded-(--anwyn-radius,0.875rem) bg-foreground/6 p-1">
                  {kinds.map((one) => (
                    <label
                      key={one.name}
                      className="grid min-h-9 cursor-pointer place-items-center rounded-[calc(var(--anwyn-radius,0.875rem)-0.25rem)] text-muted-foreground transition-colors select-none hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-xs has-focus-visible:outline-2 pointer-coarse:min-h-11 dark:has-checked:bg-foreground/12"
                    >
                      <input
                        type="radio"
                        name="kind"
                        value={one.name}
                        checked={one === kind}
                        onChange={() => setKind(one)}
                        className="sr-only"
                      />
                      {one.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <textarea
                name="message"
                aria-label={kind.ask}
                placeholder={kind.ask}
                required
                rows={4}
                maxLength={4000}
                className="block field-sizing-content max-h-60 min-h-28 w-full resize-none rounded-(--anwyn-radius,0.875rem) border border-foreground/20 bg-white/90 px-4 py-3 text-base leading-relaxed shadow-xs outline-offset-2 placeholder:text-muted-foreground focus-visible:outline-2 dark:bg-foreground/5"
              />
              {email === undefined ? (
                <Input
                  label="Email, if you’d like an answer"
                  name="email"
                  type="email"
                  autoComplete="email"
                  error={errors.email}
                />
              ) : null}
              <FormButton className="w-full">Send</FormButton>
            </div>
          )}
        </Form>
      )}
    >
      <Button variant="soft">Feedback</Button>
    </Popover>
  );
}
