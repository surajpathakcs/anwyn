import { useState, type ReactNode } from "react";
import { DatePicker, DateRangePicker } from "../../dist/date-picker.js";

/** A booking and a sailing, which say what the form would send. */
export function Stage(): ReactNode {
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent(["stay.from", "stay.to", "ferry"].map((name) => data.getAll(name).join()).join("|"));
      }}
    >
      <DateRangePicker
        label="Stay"
        locale="en-GB"
        name="stay"
        defaultMonth="2027-01"
        isUnavailable={(day) => day === "2027-01-20"}
      />
      <DatePicker label="Sailing" locale="en-GB" name="ferry" defaultValue="2027-01-03" />
      <button type="submit">Book</button>
      <output>{sent}</output>
    </form>
  );
}
