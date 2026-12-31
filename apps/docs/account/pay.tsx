"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import "anwyn/alert.css";
import "anwyn/button.css";
import { base, product } from "./base";
import { pretendToPay } from "./demo";
import { dayText, money, planOf, plans, priceOf } from "./plans";
import { useAccount } from "./session";
import { rise } from "./stage";
import type { Every, PlanId } from "./types";

const after = (every: Every): string => {
  const day = new Date();
  day.setUTCDate(day.getUTCDate() + (every === "year" ? 365 : 30));
  return dayText(day.toISOString());
};

/** A card that can't be mistaken for a real one. */
function PretendCard() {
  return (
    <div className="flex aspect-[1.7] w-full max-w-xs flex-col justify-between rounded-2xl bg-foreground p-5 text-background">
      <div className="flex items-start justify-between text-sm">
        <span className="opacity-70">Pretend card</span>
        <span className="font-medium">Visa</span>
      </div>
      <div className="tabular-nums">
        <p className="text-lg tracking-[0.12em]" aria-label="Ending 4242">
          •••• •••• •••• 4242
        </p>
        <p className="mt-1 text-sm opacity-70">08/29</p>
      </div>
    </div>
  );
}

const Line = ({ name, value, strong }: { name: string; value: string; strong?: boolean }) => (
  <div className="flex justify-between gap-6">
    <dt className={strong ? "font-medium" : "text-muted-foreground"}>{name}</dt>
    <dd className={`text-end tabular-nums ${strong ? "font-medium" : ""}`}>{value}</dd>
  </div>
);

/** Stands in for your payment service's own page. Delete it once `changePlan` answers with a real address. */
export function Pay() {
  const search = useSearchParams();
  const router = useRouter();
  const { ask } = useAccount();
  const wanted = search.get("plan");
  const plan: PlanId = plans.find(({ id }) => id === wanted)?.id ?? "team";
  const every: Every = search.get("every") === "year" ? "year" : "month";
  const cardOnly = search.has("card");
  const [state, setState] = useState<"idle" | "busy" | "paid">("idle");
  const [problem, setProblem] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const { name, seats } = planOf(plan);
  const price = money(priceOf(plan, every));
  const billing = `${base}/settings/billing`;

  const pay = async () => {
    setState("busy");
    setProblem("");
    const answer = await ask(() => pretendToPay({ plan, every, cardOnly }));
    if (!answer.ok) {
      setState("idle");
      setProblem(answer.message ?? "The payment didn't go through, and nothing was taken.");
      return;
    }
    setState("paid");
    requestAnimationFrame(() => heading.current?.focus());
  };

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <p className="border-b border-border px-5 py-3 text-center text-sm text-muted-foreground">
        A pretend payment page. In your product, this is Stripe&apos;s own, and nothing here is charged.
      </p>
      {state === "paid" ? (
        <main key="paid" className={`m-auto w-full max-w-sm px-5 py-16 ${rise}`}>
          <svg viewBox="0 0 48 48" aria-hidden="true" className="size-12">
            <circle cx="24" cy="24" r="23" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.25" />
            <path
              d="m15.500 24.500 6 6 11-13"
              pathLength={1}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-[stroke-dashoffset] delay-200 duration-600 [stroke-dasharray:1] [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1]"
            />
          </svg>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mt-8 text-3xl font-medium tracking-[-0.035em] outline-none sm:text-4xl"
          >
            {cardOnly ? "Your card is saved" : "Thank you, that’s paid"}
          </h1>
          <dl className="mt-8 grid gap-3 border-y border-border py-6">
            {cardOnly ? null : <Line name={`${name}, one ${every}`} value={price} />}
            <Line name="Card" value="Visa ending 4242" />
            {cardOnly ? null : <Line name="Next payment" value={after(every)} />}
          </dl>
          <Button className="mt-8 w-full" onClick={() => router.push(billing)}>
            Go to billing
          </Button>
        </main>
      ) : (
        <main className={`m-auto grid w-full max-w-4xl gap-x-20 gap-y-12 px-5 py-12 md:grid-cols-2 ${rise}`}>
          <section>
            <Link
              href={cardOnly ? billing : `${base}/plans`}
              className="-ms-1 inline-flex min-h-11 items-center px-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to {product.name}
            </Link>
            {cardOnly ? (
              <>
                <h1 className="mt-6 text-3xl font-medium tracking-[-0.035em]">Add a card</h1>
                <p className="mt-3 leading-7 text-pretty text-muted-foreground">
                  It pays for {name} from now on. If a payment is overdue, it&apos;s tried again straight away.
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-6 text-muted-foreground">
                  {product.name} {name}
                </h1>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-5xl font-medium tracking-[-0.045em] tabular-nums">{price}</span>
                  <span className="text-muted-foreground">a {every}</span>
                </p>
                <dl className="mt-10 grid gap-3">
                  <Line name="People" value={seats === 1 ? "1" : `Up to ${String(seats)}`} />
                  <Line name={`Then, from ${after(every)}`} value={`${price} a ${every}`} />
                  <div className="mt-3 border-t border-border pt-5">
                    <Line name="Due today" value={price} strong />
                  </div>
                </dl>
              </>
            )}
          </section>
          <section className="md:pt-17">
            <h2 className="font-medium">Pay with</h2>
            <div className="mt-4">
              <PretendCard />
            </div>
            <div aria-live="polite">
              {problem ? (
                <Alert className={`mt-6 ${rise}`} tone="bad" live="off" title="It didn’t go through">
                  {problem}
                </Alert>
              ) : null}
            </div>
            <Button className="mt-6 w-full" status={state === "busy" ? "busy" : "idle"} onClick={() => void pay()}>
              {problem ? "Try again" : cardOnly ? "Save this card" : `Pay ${price}`}
            </Button>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              {cardOnly
                ? "You can change it whenever you like."
                : "Stop whenever you like. You keep what you’ve paid for."}
            </p>
          </section>
        </main>
      )}
    </div>
  );
}
