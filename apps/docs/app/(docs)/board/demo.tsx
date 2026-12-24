"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Board, type BoardColumn } from "anwyn/board";
import "anwyn/board.css";

interface Job {
  id: string;
  title: string;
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

export function BoardDemo() {
  const [columns, setColumns] = useState(spring);
  const [added, setAdded] = useState(0);
  const add = (to: string) => {
    setAdded(added + 1);
    setColumns(
      columns.map((column) =>
        column.id === to
          ? { ...column, cards: [...column.cards, { id: `new-${added}`, title: "Another small job" }] }
          : column,
      ),
    );
  };

  return (
    <Board
      className="mt-12"
      style={{ fontSize: "0.9375rem", "--anwyn-board-column": "calc((100% - 1.5em) / 3)" } as CSSProperties}
      label="Getting ready for spring"
      columns={columns}
      onChange={setColumns}
      onAdd={add}
      keyOf={(job) => job.id}
      nameOf={(job) => job.title}
    >
      {(job) => (
        <>
          {job.photo ? (
            <Image
              src={`/samples/${job.photo}`}
              alt=""
              width={400}
              height={220}
              draggable={false}
              style={{
                width: "100%",
                height: "7em",
                objectFit: "cover",
                borderRadius: "0.25em",
                marginBottom: "0.6em",
              }}
            />
          ) : null}
          <p style={{ margin: 0 }}>{job.title}</p>
          {job.who ? <p className="mt-1 text-[0.85em] text-muted">{job.who}</p> : null}
        </>
      )}
    </Board>
  );
}
