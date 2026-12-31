"use client";

import { useEffect, useRef, useState } from "react";
import { Button, SlideButton } from "anwyn/button";
import { Counter } from "anwyn/counter";
import { Form, FormSummary, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import { Select } from "anwyn/select";
import { checkCard, createPayment, type Answer } from "./checkout-payment";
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

const place = (order: FormData): string => String(order.get("address"));

/** What this pretend server has been asked before. A real one's memory is its payment provider's. */
const seen = new Set<string>();

/**
 * Ask your server to take the payment from here. This one only pretends: the first card is refused, the second loses
 * its connection the first time, and the others work.
 */
async function charge(order: FormData, key: string): Promise<Answer> {
  await new Promise((resolve) => setTimeout(resolve, 1400));
  if (!navigator.onLine) throw new Error("Offline");
  const card = order.get("card");
  if (card === "0002") return { refused: { card: "Your bank refused this card. Nothing was taken." } };
  if (card === "0119" && !seen.has(key)) {
    seen.add(key);
    throw new Error("The connection dropped");
  }
  return { paid: "1047" };
}

/** Ask your server to cancel the payment, or give the money back. It's called with the key it was charged under. */
async function cancel(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (!navigator.onLine) throw new Error("Offline");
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
  const [payment] = useState(() => createPayment(charge, cancel));
  const [delivery, setDelivery] = useState(deliveries[0].value);
  const [card, setCard] = useState(cards[0].value);
  const [receipt, setReceipt] = useState<{ number: string; to: string } | null>(null);
  /** No answer came, so nobody knows whether it's paid. Nothing may change until somebody does. */
  const [unsure, setUnsure] = useState<FormData | null>(null);
  /** Whether they asked for that payment to be cancelled, and how it went. */
  const [leaving, setLeaving] = useState<"no" | "asking" | "unanswered">("no");
  const way = deliveries.find(({ value }) => value === delivery) ?? deliveries[0];
  const total = item.price + way.cost;

  useEffect(() => {
    if (again) heading.current?.focus({ preventScroll: true });
  }, [again]);

  const send = async (order: FormData): Promise<Errors | void> => {
    setLeaving("no");
    try {
      const answer = await payment.pay(order);
      setUnsure(null);
      if ("refused" in answer) return answer.refused;
      setReceipt({ number: answer.paid, to: place(unsure ?? order) });
    } catch (error) {
      setUnsure((held) => held ?? order);
      throw error;
    }
  };

  /** Back to an order that can be changed. If even this gets no answer, it stays held and we say so. */
  const letGo = async (): Promise<void> => {
    setLeaving("asking");
    try {
      await payment.cancel();
    } catch {
      setLeaving("unanswered");
      return;
    }
    setLeaving("no");
    setUnsure(null);
    // Not to the slide: another press of Enter, meant for Cancel, would pay.
    heading.current?.focus({ preventScroll: true });
  };

  // The connection is back: ask again for the last thing they wanted. Never pay once they've asked to cancel.
  useEffect(() => {
    if (!unsure || leaving === "asking") return;
    const ask = (): void => {
      if (leaving === "unanswered") void letGo();
      else form.current?.requestSubmit();
    };
    window.addEventListener("online", ask);
    return () => window.removeEventListener("online", ask);
  });

  return (
    <div className="@container w-full max-w-4xl">
      {/* As tall paid as unpaid, so that nothing below it moves. */}
      <div className="grid grid-cols-1 overflow-clip rounded-3xl border border-border bg-background @2xl:min-h-[33rem] @2xl:grid-cols-2">
        <div className="relative min-h-32 @2xl:min-h-0">
          <img src={item.photo.src} alt={item.photo.alt} className="absolute inset-0 size-full object-cover" />
        </div>
        <div className="min-w-0 p-5 @md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 ref={heading} tabIndex={-1} className="text-2xl font-medium tracking-[-0.03em] outline-none">
              {item.name}
            </h2>
            <span className="tabular-nums">{write(item.price)}</span>
          </div>
          <p className="mt-1 text-muted-foreground">{item.about}</p>

          <Form
            ref={form}
            aria-label="Checkout"
            // The line above the slide is good news once it's cancelled.
            className={`mt-6 ${unsure ? "" : "[&[data-anwyn-status=failed]_.anwyn-form-summary]:text-muted-foreground!"}`}
            onSubmit={send}
            check={(order) => (order.get("card") === "new" ? checkCard(order, new Date()) : {})}
            labels={{
              sending: "Paying",
              sent: "Paid. Thank you.",
              failed: !unsure
                ? "Cancelled. Nothing will be taken, and you can change your order."
                : leaving === "unanswered"
                  ? "We couldn’t reach the bank to cancel, so you may still be charged. Cancel again, or slide to pay after all."
                  : "The connection dropped, so we can’t tell if you were charged. Try again and it’s still one payment. To change anything, cancel it first.",
            }}
            sent={receipt ? <Receipt {...receipt} way={way.label} total={total} onAgain={onAgain} /> : null}
          >
            {({ errors, status }) => (
              <>
                {unsure ? (
                  <Facts
                    facts={{
                      To: place(unsure),
                      Delivery: way.label,
                      "Paying with": cards.find(({ value }) => value === card)?.label,
                    }}
                  />
                ) : null}
                {/* Kept while the order is held, so that nothing typed is lost. */}
                <div
                  hidden={unsure !== null}
                  inert={status === "sending"}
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
                  <NewCard isUsed={card === "new"} errors={errors} />
                </div>
                <div className="mt-6 flex flex-wrap items-baseline justify-between border-t border-border pt-4">
                  <span className="text-muted-foreground">In all</span>
                  <Counter value={total} format={money} locale="en-GB" className="text-2xl font-medium" />
                </div>
                <FormSummary />
                <SlideButton
                  status={status === "sending" || leaving === "asking" ? "busy" : "idle"}
                  labels={{ busy: "" }} // the form says it
                  onConfirm={() => form.current?.requestSubmit()}
                  style={{ width: "100%" }}
                >
                  {unsure ? "Slide to try again" : `Slide to pay ${write(total)}`}
                </SlideButton>
                {/* There while it's asked again too, or the focus would have nowhere to be. */}
                {unsure ? (
                  <Button
                    variant="plain"
                    className="mt-2 w-full aria-disabled:opacity-50"
                    status={leaving === "asking" ? "busy" : "idle"}
                    aria-disabled={status === "sending" || leaving === "asking"}
                    onClick={() => {
                      if (status !== "sending") void letGo();
                    }}
                  >
                    Cancel this payment
                  </Button>
                ) : null}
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
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 text-sm leading-6">
          <p>
            {customer?.name}
            <span className="block text-muted-foreground">{customer?.address}</span>
          </p>
          <Button variant="soft" className="text-sm" onClick={() => setChanging(true)}>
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
 * and these don't. While another card is chosen they keep what was typed, but aren't sent.
 */
function NewCard({ isUsed, errors }: { isUsed: boolean; errors: Errors }) {
  return (
    <fieldset disabled={!isUsed} hidden={!isUsed} className="grid gap-3 @xs:grid-cols-2 [&[hidden]]:hidden">
      <Input
        label="Card number"
        name="number"
        inputMode="numeric"
        autoComplete="cc-number"
        required
        error={errors.number}
        className="@xs:col-span-2"
      />
      <Input
        label="Expires"
        name="expires"
        placeholder="MM/YY"
        autoComplete="cc-exp"
        inputMode="numeric"
        required
        error={errors.expires}
      />
      <Input label="Security code" name="code" inputMode="numeric" autoComplete="cc-csc" required error={errors.code} />
    </fieldset>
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

function Facts({ facts }: { facts: Record<string, string | undefined> }) {
  return (
    <dl className="space-y-2">
      {Object.entries(facts).map(([name, value]) => (
        <div key={name} className="flex flex-wrap justify-between gap-x-6">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface ReceiptProps {
  number: string;
  to: string;
  way: string;
  total: number;
  onAgain: () => void;
}

function Receipt({ number, to, way, total, onAgain }: ReceiptProps) {
  return (
    <>
      <p className="text-3xl font-medium tracking-[-0.03em]">Paid. Thank you.</p>
      <div className="mt-6 border-t border-border pt-4">
        <Facts facts={{ Order: number, Paid: write(total), Delivery: way, To: to }} />
      </div>
      <Button variant="soft" className="mt-6" onClick={onAgain}>
        Buy another
      </Button>
    </>
  );
}
