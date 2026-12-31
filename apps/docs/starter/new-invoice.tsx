"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "anwyn/button";
import { DatePicker } from "anwyn/date-picker";
import { Form, FormButton, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/date-picker.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/toast.css";
import { useAccount } from "@/account/session";
import { dayFrom, locale, toPence } from "./amounts";
import { invoices } from "./base";
import { getClients, getInvoice, saveInvoice } from "./data";
import { InvoiceLines } from "./invoice-lines";
import { GoingButton } from "./landing";
import { Paper } from "./paper";
import { Failed, PageTitle } from "./parts";
import { readable } from "./rules";
import type { Invoice, InvoiceDraft } from "./types";
import { isPlan, useFailed } from "./use-failed";
import { useLoad } from "./use-load";
import { useWriting, type Written } from "./use-writing";
import { Waiting } from "./waiting";

/** `?draft=` and an id opens one that was kept for later. Each is a form of its own. */
export function NewInvoice() {
  const draft = useSearchParams().get("draft");
  return draft ? <Draft key={draft} id={draft} /> : <Writing old={null} />;
}

function Draft({ id }: { id: string }) {
  const { data, failed, again } = useLoad(useCallback(() => getInvoice(id), [id]));
  if (failed && data === undefined) return <Failed again={again} />;
  if (data === undefined) return <Waiting />;
  return <Writing old={data?.status === "draft" ? data : null} />;
}

/** The form on one side, and on the other the invoice as it will arrive. */
function Writing({ old }: { old: Invoice | null }) {
  const { session, ask } = useAccount();
  const router = useRouter();
  const { data: clients = [] } = useLoad(getClients);
  const { written, change, isBack, again, finish } = useWriting(old);
  const say = useFailed();
  const [message, setMessage] = useState<string>();
  const [wrong, setWrong] = useState<Errors>({});
  // One at a time: while it's kept it can't be sent, nor the other way round.
  const [doing, setDoing] = useState<"send" | "keep" | null>(null);
  const form = useRef<HTMLDivElement>(null);
  const { client, email, due, lines } = written;
  const edit = (part: Partial<Written>): void => {
    setWrong({});
    change(part);
  };

  const draft: InvoiceDraft = {
    id: written.id,
    client: client.trim(),
    email: email.trim(),
    due,
    lines: lines.map(({ what, price }) => ({ what: what.trim(), amount: price.trim() ? toPence(price) : 0 })),
  };

  async function save(isSent: boolean) {
    setDoing(isSent ? "send" : "keep");
    setMessage(undefined);
    setWrong({});
    const answer = await ask(() => saveInvoice(draft, isSent));
    setDoing(null);
    if (answer.ok) finish();
    else if (isPlan(answer)) say(isSent ? "It wasn’t sent" : "The draft wasn’t kept", answer);
    return answer;
  }
  async function send(): Promise<Errors | undefined> {
    const answer = await save(true);
    if (answer.ok) {
      toast.done(`Sent to ${answer.data.client}`, { text: "We’ll tell you here when it’s late." });
      router.push(`${invoices}?open=${answer.data.id}`);
      return;
    }
    if (answer.errors) return answer.errors;
    setMessage(answer.message);
    throw new Error("Not sent");
  }
  async function keep(): Promise<void> {
    const answer = await save(false);
    if (answer.ok) {
      toast.done("Kept as a draft");
      router.push(invoices);
      return;
    }
    if (answer.errors) {
      setWrong(answer.errors);
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    } else if (!isPlan(answer)) toast.failed("The draft wasn’t kept", { text: answer.message });
    throw new Error("Not kept");
  }
  const pick = (name: string): void => {
    const known = clients.find((one) => one.name === name);
    // An address that is another client's, or that we put there, goes with that client. One they typed stays.
    const isOurs = email === "" || email === written.filled || clients.some((one) => one.email === email);
    if (known && isOurs) edit({ client: name, email: known.email, filled: known.email });
    else if (email !== "" && email === written.filled) edit({ client: name, email: "", filled: "" });
    else edit({ client: name });
  };

  return (
    <>
      <PageTitle
        aside={
          <Button as={Link} href={invoices} variant="plain">
            Leave it for now
          </Button>
        }
      >
        {old ? "Finish the invoice" : "New invoice"}
      </PageTitle>
      {isBack ? (
        <p role="status" className="-mt-4 mb-8 flex flex-wrap items-center gap-x-1 text-muted-foreground">
          This is how you left it.
          <GoingButton landing="content" variant="plain" onClick={again}>
            Start afresh
          </GoingButton>
        </p>
      ) : null}
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <Form onSubmit={send} labels={{ sending: "Sending", failed: message ?? "It wasn’t sent. Please try again." }}>
          {({ errors: sending }) => {
            const errors = { ...sending, ...wrong };
            return (
              <div ref={form} className="grid gap-4">
                <Input
                  label="Client"
                  name="client"
                  list="known-clients"
                  autoComplete="off"
                  maxLength={100}
                  value={client}
                  onChange={(event) => pick(event.target.value)}
                  error={errors.client}
                />
                <datalist id="known-clients">
                  {clients.map(({ name }) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <Input
                  label="Their email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(event) => edit({ email: event.target.value })}
                  error={errors.email}
                />
                <InvoiceLines lines={lines} errors={errors} onChange={(now) => edit({ lines: now })} />
                <DatePicker
                  label="To be paid by"
                  name="due"
                  value={due}
                  onValueChange={(day) => edit({ due: day })}
                  min={dayFrom()}
                  locale={locale}
                  error={errors.due}
                />
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <Button variant="soft" disabled={doing === "send"} onClick={keep}>
                    Keep as a draft
                  </Button>
                  <FormButton disabled={doing === "keep"}>Send it</FormButton>
                </div>
              </div>
            );
          }}
        </Form>
        <section aria-label="How it will look" className="lg:sticky lg:top-12 lg:self-start">
          <div className="rounded-3xl bg-foreground/5 p-4 sm:p-10">
            <Paper {...draft} lines={readable(draft.lines)} number={old?.number} from={session?.company?.name ?? ""} />
          </div>
        </section>
      </div>
    </>
  );
}
