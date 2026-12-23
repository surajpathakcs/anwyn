import { Booking } from "../../dist/booking.js";

const slots = ["2097-03-05T09:00:00Z", "2097-03-05T11:00:00Z", "2097-03-19T20:00:00Z"];
const onBook = (): Promise<void> => new Promise((done) => setTimeout(done, 100));

export const Stage = (): React.ReactElement => (
  <Booking slots={slots} duration={30} title="Introductory call" timeZone="UTC" locale="en-GB" onBook={onBook}>
    <input aria-label="Name" name="name" />
  </Booking>
);
