"use client";

import { useState } from "react";
import { Checkbox } from "anwyn/choice";
import { TextArea } from "anwyn/fields";
import { Form, FormButton, FormStep } from "anwyn/form";
import { Input } from "anwyn/input";
import "anwyn/choice.css";
import "anwyn/fields.css";
import "anwyn/form.css";
import "anwyn/input.css";

/** Stands in for the house's server, which is never quick. */
async function send(data: FormData) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (data.get("email") === "full@example.com") return { email: "That inbox is full. Is there another?" };
}

const card = "mx-auto mt-12 max-w-md rounded-3xl border border-rule p-6 sm:p-8";
const title = "text-2xl font-medium tracking-[-0.02em] text-balance";
const plain = "block w-full rounded-2xl border border-rule bg-transparent p-4 font-[inherit]";
const again = "mt-4 cursor-pointer underline underline-offset-4";

export function AskDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className={card}>
      <Form
        key={round}
        aria-label="Ask about a room"
        onSubmit={send}
        sent={
          <>
            <p className={title}>Thank you. We&apos;ll write by this evening.</p>
            <button type="button" className={again} onClick={() => setRound(round + 1)}>
              Ask something else
            </button>
          </>
        }
      >
        {({ errors }) => (
          <>
            <p className={title}>Ask about a room</p>
            <Input label="Your name" name="name" autoComplete="name" required error={errors.name} />
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              required
              error={errors.email}
              hint="Try full@example.com to hear back from the server."
            />
            <TextArea label="What would you like to know?" name="question" required error={errors.question} />
            <Checkbox label="We may keep your address to answer you" name="keep" required />
            <FormButton>Send</FormButton>
          </>
        )}
      </Form>
    </div>
  );
}

export function StepsDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className={card}>
      <Form
        key={round}
        aria-label="Book a stay"
        onSubmit={send}
        check={(data) => {
          const [from, to] = [String(data.get("from")), String(data.get("to"))];
          return from && to && to <= from ? { to: "Leave at least one night between them." } : {};
        }}
        sent={
          <>
            <p className={title}>That&apos;s asked for. We&apos;ll confirm by email.</p>
            <button type="button" className={again} onClick={() => setRound(round + 1)}>
              Book another
            </button>
          </>
        }
      >
        {({ errors }) => (
          <>
            <FormStep title="When">
              <Input label="Arriving" name="from" type="date" required error={errors.from} />
              <Input label="Leaving" name="to" type="date" required error={errors.to} />
            </FormStep>
            <FormStep title="Who">
              <Input label="Your name" name="name" autoComplete="name" required error={errors.name} />
              <Input label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
            </FormStep>
            <FormStep title="Anything else">
              <label className="block">
                <span className="mb-2 block text-muted">A dog, a late ferry, no eggs?</span>
                <textarea className={plain} name="note" rows={3} />
              </label>
              <FormButton>Ask to book</FormButton>
            </FormStep>
          </>
        )}
      </Form>
    </div>
  );
}
