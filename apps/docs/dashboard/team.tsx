"use client";

import { useState } from "react";
import { Avatar } from "anwyn/avatar";
import { Badge } from "anwyn/badge";
import { Button } from "anwyn/button";
import { confirm } from "anwyn/confirm";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import { Select } from "anwyn/select";
import { toast } from "anwyn/toast";
import "anwyn/avatar.css";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/form.css";
import "anwyn/input.css";
import "anwyn/select.css";
import { changeRole, invite, removePerson, type Person, type Role } from "./data";

interface TeamProps {
  people: Person[];
  onChange: (people: Person[]) => void;
  /** Someone was asked, and the list has to be fetched again. */
  onInvited: () => void;
}

const choices = [
  { value: "Admin", label: "Admin" },
  { value: "Member", label: "Member" },
];

export function Team({ people, onChange, onInvited }: TeamProps) {
  const [round, setRound] = useState(0);
  const [first] = useState(() => new Set(people.map(({ id }) => id)));
  /** Who is leaving, and who stays once their row has folded. */
  const [leaving, setLeaving] = useState<{ id: string; left: Person[] } | null>(null);

  async function setRole(person: Person, role: Role) {
    onChange(people.map((each) => (each === person ? { ...each, role } : each)));
    try {
      onChange(await changeRole(person.id, role));
    } catch {
      onChange(people);
      toast.failed("That wasn't saved", { text: `${person.name} is still ${person.role.toLowerCase()}.` });
    }
  }

  async function remove(person: Person) {
    let left = people;
    const yes = await confirm({
      title: person.invited ? "Take back the invitation?" : `Remove ${person.name}?`,
      text: person.invited ? "The link in their letter stops working." : "They lose access at once. Their work stays.",
      action: person.invited ? "Take it back" : "Remove",
      danger: true,
      onConfirm: async () => {
        left = await removePerson(person.id);
      },
    });
    if (yes) setLeaving({ id: person.id, left });
  }

  return (
    <>
      <ul className="divide-y divide-border border-b border-border">
        {people.map((person) => (
          <li
            key={person.id}
            inert={leaving?.id === person.id}
            onTransitionEnd={(event) => {
              if (leaving?.id !== person.id || event.target !== event.currentTarget) return;
              setLeaving(null);
              onChange(leaving.left);
            }}
            className={`group grid transition-[grid-template-rows,opacity] duration-380 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:duration-1 ${
              leaving?.id === person.id ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"
            } ${first.has(person.id) ? "" : "starting:grid-rows-[0fr] starting:opacity-0"}`}
          >
            <div className="min-h-0 overflow-clip [overflow-clip-margin:4px]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 group-first:pt-0">
                <Avatar name={person.name} />
                <div className="min-w-40 flex-1">
                  <p className="break-words">{person.name}</p>
                  {person.invited ? (
                    <Badge className="mt-1">Invited</Badge>
                  ) : (
                    <p className="text-sm break-words text-muted-foreground">{person.email}</p>
                  )}
                </div>
                {person.role === "Owner" ? (
                  <p className="text-muted-foreground">Owner</p>
                ) : (
                  <div className="flex items-center gap-2">
                    <Select
                      label={`Role of ${person.name}`}
                      value={person.role}
                      options={choices}
                      onValueChange={(role) => void setRole(person, role as Role)}
                    />
                    <Button variant="plain" onClick={() => void remove(person)}>
                      Remove<span className="sr-only"> {person.name}</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Form
        key={round}
        className="mt-8 max-w-md"
        aria-label="Invite someone"
        onSubmit={async (data) => {
          const problems = await invite(data);
          if (problems) return problems;
          toast.done("Invitation sent", { text: String(data.get("email")) });
          onInvited();
          setRound((n) => n + 1);
        }}
      >
        {({ errors }) => (
          <>
            <Input
              label="Invite someone by email"
              name="email"
              type="email"
              required
              autoComplete="off"
              error={errors.email}
            />
            <Select label="Their role" name="role" defaultValue="Member" options={choices} />
            <FormButton>Send the invitation</FormButton>
          </>
        )}
      </Form>
    </>
  );
}
