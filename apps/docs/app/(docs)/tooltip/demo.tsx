"use client";

import { Preview, Tooltip } from "anwyn/tooltip";
import "anwyn/tooltip.css";

const tools = [
  { label: "Bold", keys: "Ctrl B", d: "M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z" },
  { label: "Italic", keys: "Ctrl I", d: "M9 4h6M5 16h6M12 4 8 16" },
  { label: "Add a link", keys: "Ctrl K", d: "M8 12l4-4M7 9l-2 2a3 3 0 0 0 4 4l2-2M13 11l2-2a3 3 0 0 0-4-4L9 7" },
  { label: "Add a photo of the room", d: "M3 5h14v10H3zM3 13l4-4 4 4 2-2 4 4" },
];

export function ToolbarDemo() {
  return (
    <div className="mt-12 flex justify-center gap-1">
      {tools.map(({ label, keys, d }) => (
        <Tooltip key={label} content={label} shortcut={keys}>
          <button
            type="button"
            aria-label={label}
            className="grid size-11 cursor-pointer place-items-center rounded-xl hover:bg-code"
          >
            <svg viewBox="0 0 20 20" className="size-5 fill-none stroke-current stroke-[1.6]" aria-hidden="true">
              <path d={d} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

export function IslandDemo() {
  return (
    <p className="mt-10 text-xl leading-9">
      On a clear morning, start early for{" "}
      <Preview
        href="#the-quiraing"
        title="The Quiraing"
        description="A ridge walk above the sea. Two hours, steep in places."
        image="/samples/p1018.jpg"
        site="Walks from the house"
      >
        the Quiraing
      </Preview>
      . If the cloud is low, the path by{" "}
      <Preview
        href="#the-falls"
        title="The falls at Rha"
        description="Ten minutes from the harbour, best after rain."
        image="/samples/p1039.jpg"
        site="Walks from the house"
      >
        the falls
      </Preview>{" "}
      is kinder. Either way, be back for{" "}
      <Preview
        href="#the-shore"
        title="Evenings on the shore"
        description="The light goes slowly here. Take a coat."
        image="/samples/p1050.jpg"
        site="The house journal"
      >
        the evening light
      </Preview>
      .
    </p>
  );
}
