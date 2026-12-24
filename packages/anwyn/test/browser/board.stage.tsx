import { useState, type ReactNode } from "react";
import { Board } from "../../dist/board.js";

export function Stage(): ReactNode {
  const [columns, setColumns] = useState([
    { id: "todo", title: "To do", cards: ["Gate", "Gutter"] },
    { id: "doing", title: "Doing", cards: ["Beds"] },
  ]);
  const [pressed, setPressed] = useState(0);
  return (
    <div style={{ minHeight: 300 }}>
      <Board label="Jobs" columns={columns} onChange={setColumns} keyOf={String} nameOf={String}>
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
    </div>
  );
}
