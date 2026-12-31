"use client";

import { useState } from "react";
import { Button } from "anwyn/button";
import { Dialog } from "anwyn/dialog";
import { Select } from "anwyn/select";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/dialog.css";
import "anwyn/select.css";
import { changeCustomer, planOf, plans, type Customer, type PlanId } from "./data";
import { day, money, StatusBadge } from "./parts";

interface CustomerPanelProps {
  customer: Customer | null;
  onClose: () => void;
  /** Something was saved. */
  onChange: () => void;
}

/** One customer, at the side of the table. A change shows at once, and goes back if it couldn't be saved. */
export function CustomerPanel({ customer, onClose, onChange }: CustomerPanelProps) {
  // Kept while the panel closes, so that it doesn't empty on its way out.
  const [shown, setShown] = useState(customer);
  const [given, setGiven] = useState(customer);
  if (customer !== given) {
    setGiven(customer);
    if (customer) setShown(customer);
  }
  if (!shown) return null;

  async function change(what: Parameters<typeof changeCustomer>[1], done: string) {
    const old = shown;
    if (!old) return;
    setShown({ ...old, ...what });
    try {
      const saved = await changeCustomer(old.id, what);
      setShown((now) => (now?.id === saved.id ? saved : now));
      onChange();
      toast.done(done);
    } catch {
      setShown((now) => (now?.id === old.id ? old : now));
      toast.failed("That wasn't saved", {
        text: `${old.name} is as it was.`,
        action: { label: "Try again", onPress: () => void change(what, done) },
      });
    }
  }

  const paused = shown.status === "Paused";
  const lines = [
    ["Status", <StatusBadge key="status" status={shown.status} />],
    ["Contact", shown.contact],
    [
      "Email",
      <a key="email" href={`mailto:${shown.email}`} className="break-all underline underline-offset-4">
        {shown.email}
      </a>,
    ],
    [
      "Plan",
      <Select
        key="plan"
        label="Plan"
        value={shown.plan}
        onValueChange={(plan) => void change({ plan: plan as PlanId }, `Moved to ${planOf(plan as PlanId).name}`)}
        options={plans.map(({ id, name, price }) => ({ value: id, label: name, detail: `${money(price)} a month` }))}
      />,
    ],
    ["Pays", shown.monthly ? `${money(shown.monthly)} a month` : "Nothing yet"],
    ["Since", day(shown.since)],
  ] as const;

  return (
    <Dialog open={customer !== null} onClose={onClose} side="right" title={shown.name}>
      <dl className="mt-2 grid grid-cols-[6rem_1fr] items-baseline gap-y-4">
        {lines.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 border-t border-border pt-8">
        <Button
          variant="soft"
          onClick={() => void change({ status: paused ? "Active" : "Paused" }, paused ? "Started again" : "Paused")}
        >
          {paused ? "Start again" : "Pause this customer"}
        </Button>
      </div>
    </Dialog>
  );
}
