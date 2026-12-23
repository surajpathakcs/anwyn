"use client";

import { useActionState } from "react";
import { Button } from "anwyn/button";
import { Input } from "anwyn/input";
import "anwyn/button.css";
import "anwyn/input.css";

const email = "hello@example.com";
const needs = ["Photographs", "A film", "Prints", "Not sure yet"];

/** Send the message on from here: to your own server, or a form service. Throw if it didn't get there. */
async function send(message: FormData): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  console.info("Would send:", Object.fromEntries(message));
}

type Result = "sent" | "failed" | null;

/** An email address for people who like email, and a short form for those who don't. */
export function Contact() {
  const [result, submit] = useActionState(async (_: Result, message: FormData): Promise<Result> => {
    try {
      await send(message);
      return "sent";
    } catch {
      return "failed";
    }
  }, null);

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

        <form action={submit}>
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
            <Input label="Your name" name="name" autoComplete="name" required />
            <Input label="Email" name="email" type="email" autoComplete="email" required />
          </div>
          <label className="mt-6 block">
            <span className="text-[0.9375rem] text-muted-foreground">Your message</span>
            <textarea
              name="message"
              required
              rows={5}
              className="mt-3 block field-sizing-content min-h-36 w-full resize-none rounded-[0.875rem] border border-foreground/15 bg-foreground/6 px-4 py-3.5 leading-relaxed outline-offset-2 focus-visible:outline-2"
            />
          </label>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button type="submit">Send it</Button>
            <p role="status" className="text-[0.9375rem] text-muted-foreground">
              {result === "sent" && "Thank you. I'll write back soon."}
              {result === "failed" && "That didn’t go through. Please try again, or email me."}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
