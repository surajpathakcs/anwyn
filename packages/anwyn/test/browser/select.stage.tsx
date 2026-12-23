import { useState, type ReactNode } from "react";
import { Select } from "../../dist/select.js";

const options = Array.from({ length: 6 }, (_, i) => ({
  value: `${i + 1}`,
  label: `Room ${i + 1}`,
  detail: `£${90 + i}`,
}));

/** A booking of one field, which says what the form would send. */
export function Stage(): ReactNode {
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll("room").join());
      }}
    >
      <Select label="Room" name="room" defaultValue="3" options={options} />
      <button type="submit">Book</button>
      <output>{sent}</output>
    </form>
  );
}
