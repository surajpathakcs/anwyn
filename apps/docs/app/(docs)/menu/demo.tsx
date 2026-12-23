"use client";

import { useState } from "react";
import { ContextMenu, Menu, type MenuItem } from "anwyn/menu";
import "anwyn/menu.css";

const albums = ["The house", "Walks", "The harbour"];

export function PhotoDemo() {
  const [name, setName] = useState("Morning over the Quiraing");
  const [album, setAlbum] = useState("Walks");
  const [dates, setDates] = useState(true);
  const [gone, setGone] = useState(false);
  const [renaming, setRenaming] = useState(false);

  const items: MenuItem[] = [
    { id: "rename", label: "Rename", shortcut: "F2", onSelect: () => setRenaming(true) },
    {
      id: "move",
      label: "Move to album",
      items: albums.map((to) => ({ id: to, label: to, checked: to === album, onSelect: () => setAlbum(to) })),
    },
    { id: "dates", label: "Show dates", checked: dates, onSelect: () => setDates(!dates) },
    { type: "separator" },
    { id: "delete", label: "Delete", danger: true, onSelect: () => setGone(true) },
  ];

  if (gone) {
    return (
      <p className="mt-12 text-center text-muted">
        The photo is gone.{" "}
        <button type="button" className="cursor-pointer underline" onClick={() => setGone(false)}>
          Bring it back
        </button>
      </p>
    );
  }
  return (
    <figure className="mx-auto mt-12 max-w-md">
      <img
        src="/samples/p1018.jpg"
        alt="Green ridges under cloud"
        className="aspect-3/2 w-full rounded-2xl object-cover"
      />
      <figcaption className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {renaming ? (
            <input
              autoFocus
              aria-label="Name"
              defaultValue={name}
              className="w-full rounded-md bg-code px-2"
              onBlur={(event) => {
                setName(event.target.value || name);
                setRenaming(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
              }}
            />
          ) : (
            <p className="truncate font-medium">{name}</p>
          )}
          <p className="text-sm text-muted">
            {album}
            {dates ? ", 14 May" : ""}
          </p>
        </div>
        <Menu
          label="Photo"
          align="end"
          items={items}
          trigger={
            <button
              type="button"
              aria-label="Photo actions"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl hover:bg-code"
            >
              <svg viewBox="0 0 20 20" className="size-5 fill-current" aria-hidden="true">
                <circle cx="4" cy="10" r="1.5" />
                <circle cx="10" cy="10" r="1.5" />
                <circle cx="16" cy="10" r="1.5" />
              </svg>
            </button>
          }
        />
      </figcaption>
    </figure>
  );
}

export function AreaDemo() {
  const [said, setSaid] = useState("Right click the harbour, or hold a finger on it.");
  return (
    <>
      <ContextMenu
        label="Harbour photo"
        className="mt-8 overflow-hidden rounded-2xl"
        items={[
          { type: "heading", label: "Portree harbour" },
          { id: "cover", label: "Use as cover", onSelect: () => setSaid("It is the cover now.") },
          { id: "copy", label: "Copy caption", shortcut: "Ctrl C", onSelect: () => setSaid("Caption copied.") },
          { id: "open", label: "Open the photo", href: "/samples/p1039.jpg" },
          { id: "print", label: "Order a print", disabled: true },
        ]}
      >
        <img src="/samples/p1039.jpg" alt="A waterfall in a green cleft" className="aspect-video w-full object-cover" />
      </ContextMenu>
      <p className="mt-3 text-center text-sm text-muted" aria-live="polite">
        {said}
      </p>
    </>
  );
}
