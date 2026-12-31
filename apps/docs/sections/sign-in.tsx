"use client";

import { useActionState } from "react";
import { Button } from "anwyn/button";
import { Input } from "anwyn/input";
import "anwyn/button.css";
import "anwyn/input.css";

const name = "Farland";
const photo = { src: "/samples/p1050.jpg", alt: "Sea stacks in a green bay" };

/** Sign the visitor in from here. Return what went wrong, or null. */
async function signIn(form: FormData): Promise<string | null> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return form.get("password") === "farland" ? null : "That’s not the password for this address.";
}

/** A form on one side and a photograph on the other. */
export function SignIn() {
  const [error, submit] = useActionState((_: string | null, form: FormData) => signIn(form), null);
  return (
    <section className="grid min-h-svh bg-background p-3 text-foreground lg:grid-cols-2">
      <div className="flex flex-col px-4 py-5 sm:px-8">
        <a href="#home" className="self-start text-lg font-medium tracking-[-0.03em]">
          {name}
        </a>
        <form action={submit} className="m-auto w-full max-w-sm py-16">
          <h1 className="text-4xl font-medium tracking-[-0.035em]">Welcome back</h1>
          <p className="mt-2 text-muted-foreground">
            New here?{" "}
            <a
              href="#join"
              className="text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
            >
              Make an account
            </a>
          </p>
          <div className="mt-10 space-y-4">
            <Input label="Email" name="email" type="email" autoComplete="email" required />
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              error={error}
            />
          </div>
          <Button type="submit" className="mt-6 w-full">
            Sign in
          </Button>
          <Button href="#link" variant="plain" className="mt-2 w-full">
            Email me a link instead
          </Button>
        </form>
      </div>
      <img src={photo.src} alt={photo.alt} className="hidden size-full rounded-2xl object-cover lg:block" />
    </section>
  );
}
