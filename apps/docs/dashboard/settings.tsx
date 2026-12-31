"use client";

import type { ReactNode } from "react";
import { Switch } from "anwyn/choice";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { Skeleton } from "anwyn/skeleton";
import { toast } from "anwyn/toast";
import "anwyn/choice.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/skeleton.css";
import { getSettings, letterKinds, saveWorkspace, type LetterId, type Person, type Workspace } from "./data";
import { Failed, PageTitle } from "./parts";
import { PlanSetting } from "./plan-setting";
import { Team } from "./team";
import { useLoad } from "./use-load";

const blank: { workspace: Workspace; people: Person[] } = {
  workspace: {
    name: "",
    email: "",
    plan: "clinic",
    seats: 8,
    letters: { failed: false, joined: false, week: false },
  },
  people: [],
};

export function Settings() {
  const { data, failed, again, put } = useLoad(getSettings, null);
  const { workspace, people } = data ?? blank;
  const setWorkspace = (next: Workspace) => put({ people, workspace: next });

  /** The switch moves at once, and goes back if it couldn't be saved. */
  async function setLetter(id: LetterId, on: boolean) {
    const letters = { ...workspace.letters, [id]: on };
    setWorkspace({ ...workspace, letters });
    try {
      await saveWorkspace({ letters });
    } catch {
      setWorkspace(workspace);
      toast.failed("That wasn't saved", { text: "The switch is back where it was." });
    }
  }

  return (
    <>
      <PageTitle>Settings</PageTitle>
      {failed && !data ? (
        <Failed again={again} />
      ) : (
        <Skeleton loading={!data} label="Loading the settings">
          <Section id="workspace" title="Workspace" text="What customers see on their bills.">
            <Form
              // A new one when the settings arrive, to start from them.
              key={data ? "ready" : "waiting"}
              className="max-w-md"
              labels={{ sent: "Saved" }}
              onSubmit={async (form) => {
                const [name, email] = [form.get("name"), form.get("email")].map(String);
                setWorkspace(await saveWorkspace({ name, email }));
              }}
            >
              <Input label="Name" name="name" required defaultValue={workspace.name} />
              <Input label="Email for bills" name="email" type="email" required defaultValue={workspace.email} />
              <FormButton>Save</FormButton>
            </Form>
          </Section>
          <Section id="team" title="Team" text="Admins can change everything but the owner.">
            <Team people={people} onChange={(next) => put({ workspace, people: next })} onInvited={again} />
          </Section>
          <Section id="plan" title="Plan" text="A new plan starts at once, and the bill follows.">
            <PlanSetting workspace={workspace} taken={people.length} onChange={setWorkspace} />
          </Section>
          <Section id="letters" title="Letters" text="We write to you when:">
            <div className="grid max-w-md gap-5">
              {letterKinds.map(({ id, label, hint }) => (
                <Switch
                  key={id}
                  label={label}
                  hint={hint}
                  checked={workspace.letters[id]}
                  onChange={(event) => void setLetter(id, event.target.checked)}
                />
              ))}
            </div>
          </Section>
        </Skeleton>
      )}
    </>
  );
}

function Section({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-6 gap-x-12 gap-y-6 border-t border-border py-10 lg:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <div>
        <h2 id={`${id}-title`} className="font-medium">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
