"use client";

import { useRef, useState, type ReactElement } from "react";
import { Avatar } from "anwyn/avatar";
import { Button } from "anwyn/button";
import { Copy } from "anwyn/copy";
import { Dialog } from "anwyn/dialog";
import { Menu } from "anwyn/menu";
import { Select } from "anwyn/select";
import { TagField } from "anwyn/tag-field";
import "anwyn/avatar.css";
import "anwyn/button.css";
import "anwyn/copy.css";
import "anwyn/dialog.css";
import "anwyn/menu.css";
import "anwyn/select.css";
import "anwyn/tag-field.css";
import type { Answer } from "./answer";
import { useGiven } from "./given";

const roles = [
  { id: "view", name: "Can view" },
  { id: "comment", name: "Can comment" },
  { id: "edit", name: "Can edit" },
] as const;
export type ShareRole = (typeof roles)[number]["id"];
/** Who the link works for: only the people in the list, or anyone who has it. */
export type ShareAccess = "people" | "anyone";

export interface SharePerson {
  id: string;
  email: string;
  /** Left out until they have joined. */
  name?: string;
  photo?: string;
  /** The owner's can't be changed. */
  role: ShareRole | "owner";
}

export interface ShareProps {
  /** What is being shared: "Autumn menu". */
  title: string;
  people: SharePerson[];
  link: string;
  access: ShareAccess;
  /** Invites them. Return the people it added, or say why not. */
  onInvite: (emails: string[], role: ShareRole) => Promise<SharePerson[] | Answer>;
  /** These three show at once, and go back if your function throws. */
  onRoleChange: (id: string, role: ShareRole) => Promise<unknown>;
  onRemove: (id: string) => Promise<unknown>;
  onAccessChange: (access: ShareAccess) => Promise<unknown>;
}

/** Somebody taken out stays until their row has folded, or until your function has refused. */
type Row = SharePerson & { isGone?: boolean };

const glides = "duration-440 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:transition-none";

const nameOf = (role: SharePerson["role"]): string => roles.find(({ id }) => id === role)?.name ?? "Owner";
const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

/** A Share button, and everything behind it: invite people, change what they can do, and copy a link. */
export function Share({ title, link, onInvite, onRoleChange, onRemove, onAccessChange, ...given }: ShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [people, setPeople] = useGiven<Row[]>(given.people);
  const [access, setAccess] = useGiven(given.access);
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<ShareRole>("view");
  const [wrong, setWrong] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [joined, setJoined] = useState<string[]>([]); // they unfold into the list
  const list = useRef<HTMLUListElement>(null);

  async function invite(): Promise<void> {
    setWrong(null);
    const answer = await onInvite(emails, role).catch((): Answer => ({}));
    if (!Array.isArray(answer)) {
      setWrong(answer.errors?.emails ?? answer.message ?? "Nobody was invited. Please try again.");
      throw new Error("Not invited");
    }
    setJoined(answer.map(({ id }) => id));
    setPeople((now) => [...now.filter(({ id }) => !answer.some((one) => one.id === id)), ...answer]);
    // The button goes, now that there is nobody left to invite.
    list.current?.focus();
    setEmails([]);
  }

  async function keep(work: Promise<unknown>, undo: () => void, sorry: string): Promise<void> {
    setFailed(null);
    try {
      await work;
    } catch {
      undo();
      setFailed(sorry);
    }
  }

  const put = (id: string, change: Partial<Row>): void =>
    setPeople((now) => now.map((one) => (one.id === id ? { ...one, ...change } : one)));

  function changeRole({ id, role: before }: Row, next: ShareRole): void {
    put(id, { role: next });
    void keep(onRoleChange(id, next), () => put(id, { role: before }), "That change wasn’t saved. Please try again.");
  }

  function remove({ id, name, email }: Row): void {
    put(id, { isGone: true });
    list.current?.focus();
    const undo = (): void => {
      setJoined([id]);
      put(id, { isGone: false });
    };
    void keep(onRemove(id), undo, `${name ?? email} is still here. Please try again.`);
  }

  function open(next: ShareAccess): void {
    setAccess(() => next);
    void keep(onAccessChange(next), () => setAccess(() => access), "The link hasn’t changed. Please try again.");
  }

  const roleMenu = (person: SharePerson): ReactElement => (
    <Menu
      label={`What ${person.name ?? person.email} can do`}
      align="end"
      trigger={
        <button
          type="button"
          aria-label={`${nameOf(person.role)}: change it for ${person.name ?? person.email}`}
          className="-mr-2 flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2 text-[0.9375rem] text-muted-foreground transition-colors hover:text-foreground aria-expanded:text-foreground"
        >
          {nameOf(person.role)}
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
            <path
              d="m4.500 6.500 3.500 3.500 3.500-3.500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      }
      items={[
        ...roles.map(({ id, name }) => ({
          id,
          label: name,
          checked: person.role === id,
          onSelect: () => person.role !== id && changeRole(person, id),
        })),
        { type: "separator" as const },
        { id: "remove", label: "Remove", danger: true, onSelect: () => remove(person) },
      ]}
    />
  );

  return (
    <>
      <Button
        onClick={() => {
          setWrong(null);
          setFailed(null);
          setJoined([]);
          setIsOpen(true);
        }}
      >
        Share
      </Button>
      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title={`Share “${title}”`}
        className="[--anwyn-dialog-width:32rem]"
      >
        <div className="space-y-3">
          <TagField
            label="Invite by email"
            value={emails}
            onValueChange={(next) => {
              setEmails(next);
              setWrong(null);
            }}
            check={(text) =>
              !isEmail(text)
                ? { error: "That isn’t a whole email address" }
                : people.some(({ email, isGone }) => !isGone && email.toLowerCase() === text.toLowerCase())
                  ? { error: "They’re already here" }
                  : text
            }
            separators={[",", ";", " ", "Enter"]}
            inputMode="email"
            autoComplete="off"
            error={wrong}
          />
          {/* Comes when there's someone to invite. */}
          <div
            inert={emails.length === 0}
            className={`grid transition-[grid-template-rows,opacity,margin] ${glides} ${
              emails.length > 0 ? "grid-rows-[1fr]" : "-mt-3 grid-rows-[0fr] opacity-0"
            }`}
          >
            {/* The room around them is for the focus ring. */}
            <div className="-m-1 flex items-center justify-between gap-3 overflow-hidden p-1">
              <Select
                label="They can"
                value={role}
                onValueChange={(next) => setRole(next as ShareRole)}
                options={roles.map(({ id, name }) => ({ value: id, label: name }))}
              />
              <Button onClick={invite}>{emails.length > 1 ? `Invite ${emails.length} people` : "Invite"}</Button>
            </div>
          </div>
        </div>

        <ul
          ref={list}
          tabIndex={-1}
          aria-label="Who can open it"
          className="-mx-2 mt-5 max-h-72 overflow-y-auto px-2 outline-none"
        >
          {people.map((person) => (
            <li
              key={person.id}
              inert={person.isGone}
              className={`items-center gap-3 transition-[height,opacity,display] transition-discrete ${glides} ${
                person.isGone ? "hidden h-0 overflow-hidden opacity-0" : "flex h-15"
              } ${joined.includes(person.id) ? "overflow-hidden starting:h-0 starting:opacity-0" : ""}`}
            >
              <Avatar name={person.name ?? person.email} src={person.photo} aria-hidden="true" />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate font-medium">{person.name ?? person.email}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {person.name ? person.email : "Invited"}
                </span>
              </span>
              {person.role === "owner" ? (
                <span className="text-[0.9375rem] text-muted-foreground">Owner</span>
              ) : (
                roleMenu(person)
              )}
            </li>
          ))}
        </ul>
        <div
          role="alert"
          className={`grid transition-[grid-template-rows] ${glides} ${failed ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        >
          <p className="overflow-hidden text-sm text-(--anwyn-error,#a8452f) dark:text-(--anwyn-error,#e08a72)">
            {failed}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <Select
            label="Who the link works for"
            value={access}
            onValueChange={(next) => open(next as ShareAccess)}
            options={[
              { value: "people", label: "Only people here" },
              { value: "anyone", label: "Anyone with the link" },
            ]}
          />
          <Copy value={link}>Copy link</Copy>
        </div>
      </Dialog>
    </>
  );
}
