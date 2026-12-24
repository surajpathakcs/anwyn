"use client";

import { useEffect, useRef, useState } from "react";
import { Button, SlideButton } from "anwyn/button";
import { Counter } from "anwyn/counter";
import { Form, FormSummary, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import { Select } from "anwyn/select";
import { createPayment, type Answer } from "./checkout-payment";
import "anwyn/button.css";
import "anwyn/counter.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/select.css";

const item = {
  name: "Quiraing",
  about: "Print, 50 × 70 cm",
  price: 85,
  photo: { src: "/samples/p1018.jpg", alt: "A green ridge above a wide, empty valley" },
};

/** Who is buying, if you know them. With null, their details are asked for. */
const customer: { name: string; email: string; address: string } | null = {
  name: "Ada Fenwick",
  email: "ada@example.com",
  address: "3 Harbour Row, Portree IV51 9DB",
};

const deliveries = [
  { value: "post", label: "Three days", cost: 4 },
  { value: "courier", label: "Tomorrow", cost: 9 },
  { value: "collect", label: "Collect it", cost: 0 },
];

/** The cards you have on file. The last lets them use another. */
const cards = [
  { value: "0002", label: "Mastercard ending 0002" },
  { value: "0119", label: "Amex ending 0119" },
  { value: "4242", label: "Visa ending 4242" },
  { value: "new", label: "Another card" },
];

const money = { style: "currency", currency: "GBP", minimumFractionDigits: 0 } as const;
const write = (amount: number): string => new Intl.NumberFormat("en-GB", money).format(amount);

/** What this pretend server has been asked before. A real one's memory is its payment provider's. */
const seen = new Set<string>();

/**
 * Ask your server to take the payment from here. This one only pretends: the first card is refused, the second loses
 * its connection the first time, and the others work.
 */
async function charge(order: FormData, key: string): Promise<Answer> {
  await new Promise((resolve) => setTimeout(resolve, 1400));
  const card = order.get("card");
  if (card === "0002") return { refused: { card: "Your bank refused this card. Nothing was taken." } };
  if (card === "0119" && !seen.has(key)) {
    seen.add(key);
    throw new Error("The connection dropped");
  }
  return { paid: "1047" };
}

/** Delivery, a card and a slide to pay, with every way it can go wrong finished. */
export function Checkout() {
  return (
    <section className="grid min-h-svh place-items-center bg-background p-3 text-foreground sm:p-8">
      <CheckoutCard />
    </section>
  );
}

/** The checkout by itself, to put in a page or a dialog. It fits the width it's given. */
export function CheckoutCard() {
  const [round, setRound] = useState(0);
  return <Purchase key={round} again={round > 0} onAgain={() => setRound((n) => n + 1)} />;
}

function Purchase({ again, onAgain }: { again: boolean; onAgain: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [pay] = useState(() => createPayment(charge));
  const [delivery, setDelivery] = useState(deliveries[0].value);
  const [card, setCard] = useState(cards[0].value);
  const [receipt, setReceipt] = useState("");
  /** No answer came, so nobody knows whether it's paid. Nothing may change until somebody does. */
  const [unsure, setUnsure] = useState(false);
  const total = item.price + (deliveries.find(({ value }) => value === delivery)?.cost ?? 0);

  useEffect(() => {
    if (again) heading.current?.focus({ preventScroll: true });
  }, [again]);

  // The connection is back: ask again without being told to.
  useEffect(() => {
    if (!unsure) return;
    const ask = (): void => form.current?.requestSubmit();
    window.addEventListener("online", ask);
    return () => window.removeEventListener("online", ask);
  }, [unsure]);

  const send = async (order: FormData): Promise<Errors | void> => {
    try {
      const answer = await pay(order);
      setUnsure(false);
      if ("refused" in answer) return answer.refused;
      setReceipt(answer.paid);
    } catch (error) {
      setUnsure(true);
      throw error;
    }
  };

  return (
    <div className="@container w-full max-w-4xl">
      {/* As tall paid as unpaid, so that nothing below it moves. */}
      <div className="grid overflow-hidden rounded-3xl border border-border bg-background @2xl:min-h-[33rem] @2xl:grid-cols-2">
        <div className="relative min-h-40 @2xl:min-h-0">
          <img src={item.photo.src} alt={item.photo.alt} className="absolute inset-0 size-full object-cover" />
        </div>
        <div className="p-5 @md:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 ref={heading} tabIndex={-1} className="text-2xl font-medium tracking-[-0.03em] outline-none">
              {item.name}
            </h2>
            <span className="tabular-nums">{write(item.price)}</span>
          </div>
          <p className="mt-1 text-muted-foreground">{item.about}</p>

          <Form
            ref={form}
            aria-label="Checkout"
            className="mt-6"
            onSubmit={send}
            labels={{
              sending: "Paying",
              failed:
                "The connection dropped before your bank could answer. Your order is held as it was. Slide again: you can’t be charged twice.",
            }}
            sent={<Receipt number={receipt} total={total} onAgain={onAgain} />}
          >
            {({ errors, status }) => (
              <>
                <div
                  inert={unsure || status === "sending"}
                  className="space-y-4 transition-opacity duration-300 inert:opacity-50 motion-reduce:transition-none"
                >
                  <Details errors={errors} />
                  <Choice words="Delivery">
                    <Select
                      label="Delivery"
                      name="delivery"
                      className="w-full"
                      value={delivery}
                      onValueChange={setDelivery}
                      options={deliveries.map(({ cost, ...one }) => ({ ...one, detail: cost ? write(cost) : "Free" }))}
                    />
                  </Choice>
                  <Choice words="Pay with">
                    <Select
                      label="Pay with"
                      name="card"
                      className="w-full"
                      value={card}
                      onValueChange={setCard}
                      options={cards}
                    />
                  </Choice>
                  {card === "new" ? <NewCard errors={errors} /> : null}
                </div>
                <div className="mt-6 flex items-baseline justify-between border-t border-border pt-4">
                  <span className="text-muted-foreground">In all</span>
                  <Counter value={total} format={money} locale="en-GB" className="text-2xl font-medium" />
                </div>
                <FormSummary />
                <SlideButton
                  status={status === "sending" ? "busy" : "idle"}
                  labels={{ busy: "" }} // the form says it
                  onConfirm={() => form.current?.requestSubmit()}
                  style={{ width: "100%" }}
                >
                  {unsure ? "Slide to try again" : `Slide to pay ${write(total)}`}
                </SlideButton>
                <Slow waiting={status === "sending"} />
              </>
            )}
          </Form>
        </div>
      </div>
    </div>
  );
}

function Choice({ words, children }: { words: string; children: React.ReactNode }) {
  return (
    <div>
      <span aria-hidden="true" className="mb-1.5 block text-sm text-muted-foreground">
        {words}
      </span>
      {children}
    </div>
  );
}

/** Who it's for and where it goes: one line if you know them, fields if you don't or they want to change it. */
function Details({ errors }: { errors: Errors }) {
  const first = useRef<HTMLInputElement>(null);
  const [changing, setChanging] = useState(false);
  const isOpen = !customer || changing || Boolean(errors.email ?? errors.name ?? errors.address);

  useEffect(() => {
    if (changing) first.current?.focus();
  }, [changing]);

  return (
    <>
      {isOpen ? null : (
        <div className="flex items-start justify-between gap-4 text-sm leading-6">
          <p>
            {customer?.name}
            <span className="block text-muted-foreground">{customer?.address}</span>
          </p>
          <Button tone="soft" className="text-sm" onClick={() => setChanging(true)}>
            Change
          </Button>
        </div>
      )}
      {/* There all along, so they're sent either way. */}
      <div hidden={!isOpen} className="space-y-3">
        <Input
          ref={first}
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={customer?.email}
          error={errors.email}
        />
        <Input
          label="Name"
          name="name"
          autoComplete="name"
          required
          defaultValue={customer?.name}
          error={errors.name}
        />
        <Input
          label="Address"
          name="address"
          autoComplete="street-address"
          required
          defaultValue={customer?.address}
          error={errors.address}
        />
      </div>
    </>
  );
}

/**
 * Put your payment provider's own card field here, such as Stripe's. Theirs keeps card numbers away from your server,
 * and these don't.
 */
function NewCard({ errors }: { errors: Errors }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Input
        label="Card number"
        name="number"
        inputMode="numeric"
        autoComplete="cc-number"
        pattern="(\d ?){12,19}"
        title="The long number on the front"
        required
        error={errors.number}
        className="col-span-2"
      />
      <Input
        label="Expires"
        name="expires"
        placeholder="MM/YY"
        autoComplete="cc-exp"
        pattern="(0[1-9]|1[0-2]) ?/ ?\d{2}"
        required
        error={errors.expires}
      />
      <Input
        label="Security code"
        name="code"
        inputMode="numeric"
        autoComplete="cc-csc"
        pattern="\d{3,4}"
        required
        error={errors.code}
      />
    </div>
  );
}

/** After a while, says that it's still going. */
function Slow({ waiting }: { waiting: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);
  return (
    <p role="status" className="mt-3 text-center text-sm text-muted-foreground empty:hidden">
      {slow ? "Your bank is taking its time. We’re still waiting." : ""}
    </p>
  );
}

function Receipt({ number, total, onAgain }: { number: string; total: number; onAgain: () => void }) {
  return (
    <>
      <p className="text-3xl font-medium tracking-[-0.03em]">Paid. Thank you.</p>
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-border pt-4">
        <dt className="text-muted-foreground">Order</dt>
        <dd className="text-right tabular-nums">{number}</dd>
        <dt className="text-muted-foreground">Paid</dt>
        <dd className="text-right tabular-nums">{write(total)}</dd>
      </dl>
      <Button tone="soft" className="mt-6" onClick={onAgain}>
        Buy another
      </Button>
    </>
  );
}
