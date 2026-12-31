"use client";

import { Share, type SharePerson } from "@/sections/share";

const people: SharePerson[] = [
  { id: "1", name: "Bea Corrin", email: "bea@example.com", role: "owner" },
  { id: "2", name: "Joseph Adeyemi", email: "joseph@example.com", role: "edit" },
  { id: "3", name: "Maya Lindqvist", email: "maya@example.com", role: "comment" },
  { id: "4", email: "fern@example.com", role: "view" },
];

// Yours: each of these can be a server function, or a call to your API.
const save = () => new Promise((resolve) => setTimeout(resolve, 700));

export default function Page() {
  return (
    <Share
      title="Autumn menu"
      link="https://example.com/menus/autumn"
      access="people"
      people={people}
      onInvite={async (emails, role) => {
        await save();
        return emails.map((email) => ({ id: email, email, role }));
      }}
      onRoleChange={save}
      onRemove={save}
      onAccessChange={save}
    />
  );
}
