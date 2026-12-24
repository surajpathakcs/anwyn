"use client";

import { useState } from "react";
import { MentionField, type Mention, type MentionOption } from "anwyn/mention-field";
import "anwyn/mention-field.css";

const PEOPLE: MentionOption[] = [
  { id: "ailsa", name: "Ailsa Munro", detail: "Room 2" },
  { id: "elif", name: "Elif Aydın", detail: "Room 5" },
  { id: "hana", name: "Hana Sato", detail: "Room 3" },
  { id: "jonas", name: "Jonas Lind", detail: "The loft" },
  { id: "mairi", name: "Màiri Nicolson", detail: "Kitchen" },
  { id: "marek", name: "Marek Nowak", detail: "Room 4" },
  { id: "tomas", name: "Tomás Vaz", detail: "Room 1" },
  { id: "una", name: "Una Vaz", detail: "Room 1" },
];
const ROOMS: MentionOption[] = [
  { id: "1", name: "Room 1", detail: "Sea side" },
  { id: "2", name: "Room 2", detail: "Sea side" },
  { id: "3", name: "Room 3", detail: "Garden" },
  { id: "4", name: "Room 4", detail: "Garden" },
  { id: "5", name: "Room 5", detail: "Garden" },
  { id: "loft", name: "The loft", detail: "Up the ladder" },
];
const TRIGGERS = { "@": PEOPLE, "#": ROOMS };
const START = "@[Hana Sato](hana) has no nuts, please. A tray for #[Room 4](4) at eight.\n";

export function MentionFieldDemo() {
  const [value, setValue] = useState(START);
  const [mentions, setMentions] = useState<readonly Mention[]>([
    { trigger: "@", id: "hana", name: "Hana Sato" },
    { trigger: "#", id: "4", name: "Room 4" },
  ]);
  return (
    <form
      className="border-rule mx-auto mt-12 grid max-w-md gap-5 rounded-3xl border p-5 sm:p-7"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-foreground text-xl font-medium text-balance">Before breakfast</p>
      <MentionField
        label="Note to the kitchen"
        name="note"
        placeholder="@ for people, # for rooms"
        triggers={TRIGGERS}
        value={value}
        onValueChange={(next, all) => {
          setValue(next);
          setMentions(all);
        }}
        maxRows={8}
        hint="@ for people, # for rooms"
      />
      <p className="text-muted min-h-[3em] text-sm wrap-anywhere">
        {mentions.length === 0
          ? "It names nobody."
          : `It names ${mentions.map(({ trigger, name }) => trigger + name).join(", ")}.`}
      </p>
    </form>
  );
}
