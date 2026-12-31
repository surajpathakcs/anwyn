import { useState, type ReactNode } from "react";
import { DatePicker, DateRangePicker } from "../../dist/date-picker.js";

interface StageProps {
  minNights?: number;
  maxNights?: number;
  /** The one day that is taken. */
  taken?: string;
}

/** A booking and a sailing, which say what the form would send. */
export function Stage({ taken, ...limits }: StageProps): ReactNode {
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
        isUnavailable={taken ? (day) => day === taken : undefined}
        {...limits}
      />
      <DatePicker label="Sailing" locale="en-GB" name="ferry" defaultValue="2027-01-03" />
      <button type="submit">Book</button>
      <output>{sent}</output>
    </form>
  );
}
