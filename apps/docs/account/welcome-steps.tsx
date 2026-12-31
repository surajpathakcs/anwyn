"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "anwyn/button";
import { RadioCards } from "anwyn/choice";
import { Input } from "anwyn/input";
import { Select } from "anwyn/select";
import { TagField } from "anwyn/tag-field";
import "anwyn/button.css";
import "anwyn/choice.css";
import "anwyn/input.css";
import "anwyn/select.css";
import "anwyn/tag-field.css";
import { api } from "./api";
import { money, plans, roleName, trialDays } from "./plans";
import { useAccount } from "./session";
import { rise, Title } from "./stage";
import type { PlanId, Result, Role } from "./types";

/** What has been typed so far. It outlives the steps, so going back finds it again. */
export interface Draft {
  name: string;
  company: string;
  size: string;
  use: string;
  emails: string[];
  /** Those whose invite has gone. */
  invited: string[];
  role: Role;
  plan: PlanId | "trial";
}
export interface StepProps {
  draft: Draft;
  change: (part: Partial<Draft>) => void;
  /** On to the next step. */
  next: () => void;
}

export const uses = [
  { value: "design", label: "Design work" },
  { value: "software", label: "Software" },
  { value: "advice", label: "Advice and training" },
  { value: "other", label: "Something else" },
];

type Problem = Extract<Result, { ok: false }>;

/** A step's form: its title, its fields, what went wrong and the button. */
function StepForm(props: {
  title: ReactNode;
  text: ReactNode;
  button: ReactNode;
  /** Sends it. Answers with what's wrong, or nothing once it's done. */
  send: () => Promise<Problem | undefined>;
  children: (errors: Record<string, string>) => ReactNode;
  other?: ReactNode;
}) {
  const [status, setStatus] = useState<"idle" | "busy">("idle");
  const [problem, setProblem] = useState<Problem>();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Straight to typing, except where that would only open a phone's keyboard over a choice.
    form.current?.querySelector<HTMLElement>("input:not([type=radio], [type=hidden])")?.focus({ preventScroll: true });
  }, []);
  return (
    <form
      ref={form}
      noValidate
      className={rise}
      onSubmit={async (event) => {
        event.preventDefault();
        if (status === "busy") return;
        setStatus("busy");
        const wrong = await props.send();
        setProblem(wrong);
        setStatus("idle");
        if (wrong?.errors)
          requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      }}
    >
      <Title text={props.text}>{props.title}</Title>
      <div className="mt-8 grid gap-5">{props.children(problem?.errors ?? {})}</div>
      <p role="alert" className="mt-5 text-sm leading-6 text-pretty empty:hidden">
        {problem?.message}
      </p>
      <Button type="submit" status={status} className="mt-6 w-full">
        {props.button}
      </Button>
      {props.other}
    </form>
  );
}

export function NameStep({ draft, change, next }: StepProps) {
  const { ask, put } = useAccount();
  return (
    <StepForm
      title="What should we call you?"
      text="It's the name your team will see."
      button="Continue"
      send={async () => {
        const result = await ask(() => api.saveProfile({ name: draft.name }));
        if (!result.ok) return result;
        put(result.data);
        next();
      }}
    >
      {(errors) => (
        <Input
          label="Your name"
          name="name"
          autoComplete="name"
          value={draft.name}
          error={errors.name}
          onChange={(event) => change({ name: event.currentTarget.value })}
        />
      )}
    </StepForm>
  );
}

export function CompanyStep({ draft, change, next }: StepProps) {
  const { ask, put } = useAccount();
  return (
    <StepForm
      title="Where do you work?"
      text="A company, a studio or just you. You can change it later."
      button="Continue"
      send={async () => {
        const { company: name, size, use } = draft;
        const result = await ask(() => api.createCompany({ name, size, use }));
        if (!result.ok) return result;
        next();
        put(result.data);
      }}
    >
      {(errors) => (
        <>
          <Input
            label="Company name"
            name="company"
            autoComplete="organization"
            value={draft.company}
            error={errors.company}
            onChange={(event) => change({ company: event.currentTarget.value })}
          />
          <RadioCards
            label="How many of you are there?"
            columns={2}
            value={draft.size}
            onValueChange={(size) => change({ size })}
            options={[
              { value: "1", label: "Just me" },
              { value: "2-10", label: "2 to 10" },
              { value: "11-50", label: "11 to 50" },
              { value: "51+", label: "More" },
            ]}
          />
          <div>
            <p className="mb-2.5 font-medium">What do you send invoices for?</p>
            <Select
              className="w-full"
              label="What you send invoices for"
              value={draft.use}
              onValueChange={(use) => change({ use })}
              options={uses}
            />
          </div>
        </>
      )}
    </StepForm>
  );
}

export function InviteStep({ draft, change, next }: StepProps) {
  const { ask } = useAccount();
  const count = draft.emails.length;
  return (
    <StepForm
      title="Who's joining you?"
      text="We'll email each of them a link. It works for seven days."
      button={count === 0 ? "Continue" : count === 1 ? "Send 1 invite" : `Send ${String(count)} invites`}
      send={async () => {
        if (count === 0) {
          next();
          return;
        }
        const result = await ask(() => api.invite({ emails: draft.emails, role: draft.role }));
        if (result.ok) {
          change({ emails: [], invited: [...draft.invited, ...draft.emails] });
          next();
          return;
        }
        if (!result.errors) return result;
        // The good ones have gone. Only those to put right stay.
        const wrong = result.errors;
        const isWrong = (email: string) => email.trim().toLowerCase() in wrong;
        const sent = draft.emails.filter((email) => !isWrong(email));
        change({ emails: draft.emails.filter(isWrong), invited: [...draft.invited, ...sent] });
        const list = Object.entries(wrong).map(([email, why]) => `${email} ${why}.`);
        return { ...result, errors: { emails: list.join(" ") } };
      }}
      other={
        <Button variant="plain" className="mt-2 w-full" onClick={next}>
          {draft.invited.length > 0 ? "Go on without them" : "I'll do this later"}
        </Button>
      }
    >
      {(errors) => (
        <>
          <TagField
            label="Email addresses"
            inputMode="email"
            autoCapitalize="none"
            separators={[",", " ", ";", "Enter"]}
            value={draft.emails}
            onValueChange={(emails) => change({ emails })}
            check={(tag) =>
              /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(tag) ? tag : { error: "That isn't an email address" }
            }
            hint={
              draft.invited.length > 0
                ? `Sent to ${draft.invited.join(", ")}`
                : "Put a comma or press Enter after each one"
            }
            error={errors.emails}
          />
          <RadioCards
            label="They'll join as"
            columns={2}
            value={draft.role}
            onValueChange={(role) => change({ role: role as Role })}
            options={[
              { value: "member", label: roleName("member"), hint: "Works on invoices" },
              { value: "admin", label: roleName("admin"), hint: "Can invite people too" },
            ]}
          />
        </>
      )}
    </StepForm>
  );
}

export function PlanStep({ draft, change, next, leave }: StepProps & { leave: (to: string) => void }) {
  const { ask } = useAccount();
  const taken = draft.invited.length + 1;
  const plan = plans.find(({ id }) => id === draft.plan);
  return (
    <StepForm
      title="Try it first, or settle in"
      text="You can change your plan or stop whenever you like."
      button={plan ? `Continue with ${plan.name}` : `Start my ${String(trialDays)} days`}
      send={async () => {
        if (draft.plan === "trial") {
          next();
          return;
        }
        const wanted = draft.plan;
        const result = await ask(() => api.changePlan({ plan: wanted, every: "month" }));
        if (!result.ok) return result;
        if (result.data.to) leave(result.data.to);
        else next();
      }}
    >
      {() => (
        <RadioCards
          label="Your plan"
          columns={1}
          value={draft.plan}
          onValueChange={(chosen) => change({ plan: chosen as Draft["plan"] })}
          options={[
            {
              value: "trial",
              label: `Free for ${String(trialDays)} days`,
              hint: "Everything in Team. No card needed.",
            },
            ...plans.map(({ id, name, blurb, price, seats }) => ({
              value: id,
              label: (
                <span className="flex justify-between gap-4">
                  {name}
                  <span className="font-normal text-muted-foreground tabular-nums">{money(price)} a month</span>
                </span>
              ),
              hint: seats < taken ? `Too small for ${String(taken)} of you` : blurb,
              disabled: seats < taken,
            })),
          ]}
        />
      )}
    </StepForm>
  );
}
