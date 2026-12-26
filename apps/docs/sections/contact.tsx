"use client";

import { useState } from "react";
import { Form, FormButton, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import "anwyn/form.css";
import "anwyn/input.css";
import type { Send } from "./answer";

const email = "hello@example.com";
const needs = ["Photographs", "A film", "Prints", "Not sure yet"];

export interface ContactMessage {
  need: string;
  name: string;
  email: string;
  message: string;
}

/** An email address for people who like email, and a short form for those who don't. `onSend` takes it from there. */
export function Contact({ onSend }: { onSend: Send<ContactMessage> }) {
  const [why, setWhy] = useState<string>();

  async function send(data: FormData): Promise<Errors | void> {
    setWhy(undefined);
    const read = (name: string) => String(data.get(name) ?? "");
    const answer = await onSend({
      need: read("need"),
      name: read("name"),
      email: read("email"),
      message: read("message"),
    });
    if (answer?.errors) return answer.errors;
    if (answer?.message) {
      setWhy(answer.message);
      throw new Error(answer.message);
    }
  }

  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-2 lg:gap-24">
        <div className="flex flex-col">
          <h2 className="text-5xl leading-[0.98] font-medium tracking-[-0.045em] text-balance sm:text-7xl">
            Tell me about the place
          </h2>
          <p className="mt-6 max-w-sm text-lg leading-relaxed text-pretty text-muted-foreground">
            Where it is, who lives there, and when you need the pictures. I answer within two days.
          </p>
          <a
            href={`mailto:${email}`}
            className="mt-8 self-start text-lg underline decoration-border underline-offset-6 transition-colors hover:decoration-current lg:mt-auto"
          >
            {email}
          </a>
        </div>

        <Form
          onSubmit={send}
          labels={{ failed: `${why ?? "That didn\'t go through. Please try again."} You can also write to ${email}.` }}
          sent={<p className="text-3xl font-medium tracking-[-0.03em]">Thank you. I’ll write back soon.</p>}
        >
          {({ errors }) => (
            <div>
              <fieldset>
                <legend className="text-[0.9375rem] text-muted-foreground">What do you need?</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {needs.map((need, i) => (
                    <label
                      key={need}
                      className="cursor-pointer rounded-full border border-border px-4 py-2 transition-colors select-none has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
                    >
                      <input type="radio" name="need" value={need} defaultChecked={i === 0} className="sr-only" />
                      {need}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <Input label="Your name" name="name" autoComplete="name" required error={errors.name} />
                <Input label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
              </div>
              <label className="mt-6 mb-6 block">
                <span className="text-[0.9375rem] text-muted-foreground">Your message</span>
                <textarea
                  name="message"
                  required
                  rows={5}
                  className="mt-3 block field-sizing-content min-h-36 w-full resize-none rounded-(--anwyn-radius,0.875rem) border border-foreground/20 bg-white/90 shadow-xs dark:bg-foreground/5 px-4 py-3.5 leading-relaxed outline-offset-2 focus-visible:outline-2"
                />
              </label>
              <FormButton>Send it</FormButton>
            </div>
          )}
        </Form>
      </div>
    </section>
  );
}
