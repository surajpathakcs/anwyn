"use client";

import { useEffect, useRef, useState } from "react";
import { Switch } from "anwyn/choice";
import "anwyn/choice.css";
import { Form, FormButton } from "anwyn/form";
import "anwyn/form.css";
import { Input } from "anwyn/input";
import "anwyn/input.css";
import { ask, type Mode } from "./server";

/** A form that sends to the pretend server. When that goes wrong it's sent by itself, so there is something to see. */
export function Customer({ mode }: { mode: Mode }) {
  // Kept out here, so the words are still there whatever happens to the server.
  const [business, setBusiness] = useState("Harlow Climbing");
  const [email, setEmail] = useState("jo@harlow.test");
  const form = useRef<HTMLFormElement>(null);
  const tries = useRef(0);

  useEffect(() => {
    tries.current = 0;
    const isFilled = form.current?.matches(":valid");
    if (isFilled && (mode === "slow" || mode === "down")) form.current?.requestSubmit();
  }, [mode]);

  return (
    <Form key={mode} ref={form} aria-label="Add a customer" onSubmit={() => ask(mode, tries.current++)}>
      {({ errors }) => (
        <>
          <Input
            label="Business"
            name="business"
            required
            autoComplete="off"
            value={business}
            onChange={(event) => setBusiness(event.target.value)}
            error={errors.business}
          />
          <Input
            label="Email"
            name="email"
            type="email"
            required
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
          <Switch label="Send a welcome email" defaultChecked />
          <FormButton>Add customer</FormButton>
        </>
      )}
    </Form>
  );
}
