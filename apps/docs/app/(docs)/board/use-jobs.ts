// The demo's jobs, and what can be done to them.
import { useRef, useState } from "react";
import type { BoardColumn } from "anwyn/board";

export interface Job {
  id: string;
  title: string;
  note?: string;
  who?: string;
  photo?: string;
}

const spring: BoardColumn<Job>[] = [
  {
    id: "todo",
    title: "To do",
    cards: [
      { id: "gate", title: "Paint the gate", who: "Mairi" },
      { id: "path", title: "Clear the path to the shore", photo: "p1018.jpg" },
      { id: "gutter", title: "Mend the gutter over the porch" },
      { id: "linen", title: "Air the winter linen", who: "Ishbel" },
    ],
  },
  {
    id: "doing",
    title: "Doing",
    limit: 3,
    cards: [
      { id: "room", title: "Limewash the sea room", photo: "p1015.jpg", who: "Calum" },
      { id: "beds", title: "Turn over the herb beds" },
    ],
  },
  {
    id: "done",
    title: "Done",
    cards: [
      { id: "stove", title: "Sweep the stove flue", who: "Calum" },
      { id: "boat", title: "Book the chimney man" },
      { id: "wood", title: "Stack the driftwood", photo: "p1043.jpg" },
    ],
  },
];

export function useJobs() {
  const [columns, setColumns] = useState(spring);
  const written = useRef(0);

  const write = (title: string, to: string) => {
    const id = `written-${(written.current += 1)}`;
    setColumns((now) =>
      now.map((column) => (column.id === to ? { ...column, cards: [...column.cards, { id, title }] } : column)),
    );
  };

  const change = (id: string, next: (job: Job) => Job | null) =>
    setColumns((now) =>
      now.map((column) => ({
        ...column,
        cards: column.cards.flatMap((job) => (job.id === id ? (next(job) ?? []) : job)),
      })),
    );

  const save = (job: Job) => change(job.id, () => job);
  const remove = (id: string) => change(id, () => null);

  return { columns, setColumns, write, save, remove };
}
