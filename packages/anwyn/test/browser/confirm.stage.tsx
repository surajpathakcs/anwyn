import { StrictMode, useState, type ReactNode } from "react";
import { confirm, Confirmer } from "../../dist/confirm.js";

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** Rooms that can be taken off a list, in React's development mode. */
export function Stage({ dir }: { dir?: "rtl" }): ReactNode {
  const [rooms, setRooms] = useState(["Loft", "Byre", "Garden room"]);
  const [said, setSaid] = useState("nothing");
  const remove = (room: string): void => setRooms((now) => now.filter((other) => other !== room));
  const ask = async (room: string): Promise<void> => {
    const yes = await confirm({
      title: `Delete the ${room.toLowerCase()}?`,
      text: "Its bookings go with it. This can't be undone.",
      action: "Delete",
      danger: true,
      // The byre has a guest in it, the first time.
      onConfirm:
        room === "Byre"
          ? async () => {
              await wait(300);
              throw new Error("Someone is staying there until Friday.");
            }
          : undefined,
    });
    setSaid(yes ? `deleted ${room}` : `kept ${room}`);
    if (yes) remove(room);
  };
  return (
    <StrictMode>
      <div dir={dir}>
        <ul aria-label="Rooms">
          {rooms.map((room) => (
            <li key={room} style={{ marginBlockEnd: 8 }}>
              <button type="button" onClick={() => void ask(room)}>
                Delete {room}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            void confirm({ title: "Close the house?", type: "close", action: "Close it" }).then((yes) =>
              setSaid(yes ? "closed" : "open"),
            )
          }
        >
          Close the house
        </button>
        <button
          type="button"
          onClick={() =>
            void confirm({
              title: "Sell the house?",
              onConfirm: async () => {
                if (!(await confirm({ title: "Really sell it?", action: "Really" }))) throw new Error("Kept.");
              },
            }).then((yes) => setSaid(yes ? "sold" : "not sold"))
          }
        >
          Sell the house
        </button>
        <output data-testid="said">{said}</output>
        <Confirmer />
      </div>
    </StrictMode>
  );
}
