"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "anwyn/avatar";
import { Badge } from "anwyn/badge";
import { Button } from "anwyn/button";
import { confirm } from "anwyn/confirm";
import { Progress } from "anwyn/progress";
import { Select } from "anwyn/select";
import { toast } from "anwyn/toast";
import "anwyn/avatar.css";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/confirm.css";
import "anwyn/progress.css";
import "anwyn/select.css";
import "anwyn/toast.css";
import { api } from "./api";
import { base } from "./base";
import { InvitePeople } from "./invite-people";
import { roleName, roles } from "./plans";
import { useAccount } from "./session";
import { Failed, fromNow, PageTitle, Part, SoftList, Waiting } from "./settings-frame";
import type { Invite, Member, Result, Role, Team as TeamData } from "./types";

const choices = roles.map(({ id, name }) => ({ value: id, label: name }));
/** What an admin can choose from. Only an owner can make another. */
const fewer = choices.filter(({ value }) => value !== "owner");
const nowAs: Record<Role, string> = { owner: "an owner", admin: "an admin", member: "a member" };

export function Team() {
  const { session, ask } = useAccount();
  const [team, setTeam] = useState<TeamData | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const again = useCallback(() => setRound((n) => n + 1), []);

  useEffect(() => {
    let current = true;
    void ask(() => api.getTeam()).then((answer) => {
      if (!current) return;
      setFailed(!answer.ok);
      if (answer.ok) setTeam(answer.data);
    });
    return () => {
      current = false;
    };
  }, [ask, round]);

  if (!session) return null;
  if (!team) return failed ? <Failed again={again} /> : <Waiting />;
  const isLead = session.role !== "member";
  const isOwner = session.role === "owner";
  const taken = team.members.length + team.invites.length;
  const isFull = taken >= team.seats;

  async function change(call: () => Promise<Result<TeamData>>, done: string, not: string) {
    const answer = await ask(call);
    if (answer.ok) {
      setTeam(answer.data);
      toast.done(done);
    } else toast.failed(not, { text: answer.message });
    return answer.ok;
  }
  async function setRole(member: Member, role: Role) {
    const before = team;
    setTeam(
      (now) => now && { ...now, members: now.members.map((one) => (one.id === member.id ? { ...one, role } : one)) },
    );
    const saved = await change(
      () => api.changeRole({ id: member.id, role }),
      `${member.name} is ${nowAs[role]} now`,
      `${member.name} is still ${roleName(member.role).toLowerCase()}`,
    );
    if (!saved) setTeam(before);
  }
  /** Asked first, because the other could then take your own place away. */
  async function makeOwner(member: Member) {
    const yes = await confirm({
      title: `Make ${member.name || member.email} an owner?`,
      text: "They can do all you can: change the plan, see the invoices, and remove people, you included. You stay an owner too.",
      action: "Make them an owner",
    });
    if (yes) await setRole(member, "owner");
  }
  async function remove(member: Member) {
    let left: TeamData | null = null;
    const yes = await confirm({
      title: `Remove ${member.name}?`,
      text: "They lose access at once. Their work stays with the team.",
      action: "Remove",
      danger: true,
      onConfirm: async () => {
        const answer = await ask(() => api.removeMember({ id: member.id }));
        if (!answer.ok) throw new Error(answer.message);
        left = answer.data;
      },
    });
    if (yes && left) setTeam(left);
  }

  const memberRow = (member: Member) => {
    const isYou = member.id === session.user.id;
    return (
      <>
        <Avatar name={member.name || member.email} />
        <div className="min-w-40 flex-1">
          <p className="flex flex-wrap items-center gap-2 break-words">
            {member.name || member.email}
            {isYou ? <Badge>You</Badge> : null}
          </p>
          <p className="text-sm break-words text-muted-foreground">
            {member.email}
            {isYou ? "" : `, here ${fromNow(member.seen)}`}
          </p>
        </div>
        {isLead && !isYou && (isOwner || member.role !== "owner") ? (
          <div className="flex items-center gap-1 max-sm:w-full max-sm:ps-14">
            <Select
              label={`Role of ${member.name}`}
              value={member.role}
              options={isOwner ? choices : fewer}
              onValueChange={(role) => void (role === "owner" ? makeOwner(member) : setRole(member, role as Role))}
            />
            <Button variant="plain" onClick={() => void remove(member)}>
              Remove<span className="sr-only"> {member.name}</span>
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground">{roleName(member.role)}</p>
        )}
      </>
    );
  };
  const inviteRow = (invite: Invite) => (
    <>
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/50 text-muted-foreground"
      >
        <svg viewBox="0 0 20 20" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="3" y="4.5" width="14" height="11" rx="2" />
          <path d="m3.500 6 6.500 5 6.500-5" />
        </svg>
      </span>
      <div className="min-w-40 flex-1">
        <p className="break-words">{invite.email}</p>
        <p className="text-sm text-muted-foreground">
          {roleName(invite.role)}, runs out {fromNow(invite.expires)}
        </p>
      </div>
      {isLead ? (
        <div className="flex gap-1 max-sm:w-full max-sm:ps-10">
          <Button
            variant="plain"
            onClick={() =>
              change(() => api.resendInvite({ id: invite.id }), "Sent again, for another 7 days", "It wasn't sent")
            }
          >
            Send again<span className="sr-only"> to {invite.email}</span>
          </Button>
          <Button
            variant="plain"
            onClick={() => change(() => api.cancelInvite({ id: invite.id }), "Taken back", "It's still open")}
          >
            Take back<span className="sr-only"> the invite to {invite.email}</span>
          </Button>
        </div>
      ) : null}
    </>
  );

  return (
    <>
      <PageTitle
        text={
          isLead
            ? "Who is here, and what they can do."
            : "Who is here. An owner or an admin can invite people and change roles."
        }
      >
        Team
      </PageTitle>
      <div className="mt-10 flex flex-wrap items-end gap-x-6 gap-y-4">
        <Progress
          className="min-w-56 flex-1"
          label="Seats taken"
          value={Math.min(100, Math.round((taken / team.seats) * 100))}
          format={() => `${String(taken)} of ${String(team.seats)}`}
        />
        {isOwner ? (
          <Button as={Link} href={`${base}/plans`} variant={isFull ? "solid" : "soft"}>
            {isFull ? "Get more seats" : "See bigger plans"}
          </Button>
        ) : null}
      </div>
      <div className="mt-6">
        <SoftList items={team.members} idOf={({ id }) => id}>
          {memberRow}
        </SoftList>
      </div>
      {team.members.length === 1 && team.invites.length === 0 ? (
        <p className="mt-6 leading-7 text-muted-foreground">
          It&apos;s just you so far.{isLead ? " Most things here are better with someone to share them." : ""}
        </p>
      ) : null}

      {team.invites.length > 0 ? (
        <div className={`mt-12 transition-opacity duration-600 starting:opacity-0`}>
          <h2 className="text-lg font-medium tracking-[-0.015em]">Waiting for an answer</h2>
          <div className="mt-2">
            <SoftList items={team.invites} idOf={({ id }) => id}>
              {inviteRow}
            </SoftList>
          </div>
        </div>
      ) : null}

      {isLead ? (
        <Part title="Invite people" text="They get an email with a link that works for 7 days.">
          <InvitePeople onSent={again} />
        </Part>
      ) : null}
    </>
  );
}
