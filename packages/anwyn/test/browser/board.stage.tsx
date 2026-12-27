import { useState, type ReactNode } from "react";
import { Board } from "../../dist/board.js";

export function Stage(): ReactNode {
  const [columns, setColumns] = useState([
    { id: "todo", title: "To do", cards: ["Gate", "Gutter"] },
    { id: "doing", title: "Doing", cards: ["Beds"] },
  ]);
  const [pressed, setPressed] = useState(0);
  const [opened, setOpened] = useState("");
  const write = (text: string, to: string): void =>
    setColumns((now) => now.map((c) => (c.id === to ? { ...c, cards: [...c.cards, text] } : c)));
  return (
    <div style={{ minHeight: 300 }}>
      <Board
        label="Jobs"
        columns={columns}
        onColumnsChange={setColumns}
        onWrite={write}
        onOpen={setOpened}
        keyOf={String}
        nameOf={String}
      >
        {(card) => (
          <>
            <p style={{ margin: 0 }}>{card}</p>
            <button type="button" onClick={() => setPressed((n) => n + 1)}>
              Note {card}
            </button>
          </>
        )}
      </Board>
      <output>{pressed}</output>
      <p data-testid="opened">{opened}</p>
    </div>
  );
}
