"use client";

import { useState } from "react";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import { RadioCards } from "anwyn/choice";
import { Dialog } from "anwyn/dialog";
import "anwyn/alert.css";
import "anwyn/button.css";
import "anwyn/choice.css";
import "anwyn/dialog.css";
import { api } from "./api";
import { dayText, planOf } from "./plans";
import { useAccount } from "./session";
import type { Billing } from "./types";

const reasons = [
  { value: "price", label: "It costs too much" },
  { value: "missing", label: "It’s missing something" },
  { value: "finished", label: "I’m done with it for now" },
  { value: "other", label: "Something else" },
];

interface CancelPlanProps {
  billing: Billing;
  open: boolean;
  onClose: () => void;
  onDone: (billing: Billing) => void;
}

/** Says what happens and when, asks why once, and does it. */
export function CancelPlan({ billing, open, onClose, onDone }: CancelPlanProps) {
  const { ask } = useAccount();
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { name } = planOf(billing.plan);
  const until = dayText(billing.until);

  const cancel = async () => {
    setBusy(true);
    setProblem("");
    const answer = await ask(() => api.cancelPlan({ why }));
    setBusy(false);
    if (answer.ok) onDone(answer.data);
    else setProblem(answer.message ?? "That didn't go through, and your plan is as it was.");
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Cancel ${name}?`} text={`It works as now until ${until}.`}>
      <ul className="grid list-disc gap-2 ps-5 leading-6 marker:text-muted-foreground">
        <li>
          {billing.status === "past-due"
            ? "The payment you missed may still be tried until then. Nothing is charged after that."
            : "You won't be charged again."}
        </li>
        <li>Your invoices are kept for 90 days after that, and you can download them.</li>
        <li>You can change your mind until then, with one press.</li>
      </ul>
      <RadioCards
        className="mt-7"
        label="Why are you leaving? You can skip this."
        value={why}
        onValueChange={setWhy}
        options={reasons}
        columns={2}
      />
      {problem ? (
        <Alert className="mt-6" tone="bad" title="It didn’t go through">
          {problem}
        </Alert>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <Button variant="soft" onClick={onClose}>
          Keep {name}
        </Button>
        <Button status={busy ? "busy" : "idle"} onClick={() => void cancel()}>
          Cancel the plan
        </Button>
      </div>
    </Dialog>
  );
}
