"use client";

import { useState } from "react";
import { Button } from "anwyn/button";
import { RadioCards } from "anwyn/choice";
import { Progress } from "anwyn/progress";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/choice.css";
import "anwyn/progress.css";
import { planOf, plans, saveWorkspace, type PlanId, type Workspace } from "./data";
import { money } from "./parts";

interface PlanSettingProps {
  workspace: Workspace;
  /** Seats in use. */
  taken: number;
  onChange: (workspace: Workspace) => void;
}

export function PlanSetting({ workspace, taken, onChange }: PlanSettingProps) {
  const [chosen, setChosen] = useState<PlanId | null>(null);
  const plan = chosen ?? workspace.plan;
  return (
    <div className="grid max-w-xl gap-8">
      <Progress
        label="Seats taken"
        value={Math.min(100, Math.round((taken / workspace.seats) * 100))}
        format={() => `${String(taken)} of ${String(workspace.seats)}`}
      />
      <RadioCards
        label="Your plan"
        value={plan}
        onValueChange={(id) => setChosen(id as PlanId)}
        options={plans.map(({ id, name, price, seats }) => ({
          value: id,
          label: name,
          hint:
            seats < taken
              ? `Too small for your team of ${String(taken)}`
              : seats === 1
                ? "1 seat"
                : `${String(seats)} seats`,
          detail: `${money(price)} a month`,
          disabled: seats < taken,
        }))}
      />
      <div>
        <Button
          disabled={plan === workspace.plan}
          onClick={async () => {
            onChange(await saveWorkspace({ plan, seats: planOf(plan).seats }));
            setChosen(null);
            toast.done(`You're on ${planOf(plan).name} now`);
          }}
        >
          Change plan
        </Button>
      </div>
    </div>
  );
}
