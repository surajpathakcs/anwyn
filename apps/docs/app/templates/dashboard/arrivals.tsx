import { Button } from "anwyn/button";
import { Progress } from "anwyn/progress";
import "anwyn/button.css";
import "anwyn/progress.css";
import { house, roomOf, rooms, type Booking } from "./content";

interface ArrivalsProps {
  arrivals: Booking[];
  checkedIn: readonly string[];
  /** Rooms with someone sleeping in them tonight. */
  occupied: number;
  onCheckIn: (booking: Booking) => void;
}

/** The thing that matters most today, so it has the largest type and the only solid buttons. */
export function Arrivals({ arrivals, checkedIn, occupied, onCheckIn }: ArrivalsProps) {
  const waiting = arrivals.filter((booking) => !checkedIn.includes(booking.id)).length;
  return (
    <section id="tonight" aria-labelledby="tonight-title" className="scroll-mt-6">
      <p className="text-sm text-(--quiet)">{house.today}</p>
      <h1 id="tonight-title" className="mt-1 text-4xl font-medium tracking-tight text-balance sm:text-5xl">
        {waiting === 0 ? "Everyone is in" : `${waiting} still to arrive`}
      </h1>

      <ol className="mt-8 grid gap-7">
        {arrivals.map((booking) => {
          const here = checkedIn.includes(booking.id);
          return (
            <li key={booking.id} className="grid grid-cols-[3.5rem_1fr] gap-x-4 sm:grid-cols-[4.5rem_1fr_auto]">
              <p className="pt-0.5 text-lg tabular-nums text-(--accent)">{booking.eta}</p>
              <div>
                <p className="text-lg font-medium">{booking.guest}</p>
                <p className="text-sm text-(--quiet)">
                  {roomOf(booking).name} · {booking.party} {booking.party === 1 ? "guest" : "guests"} · {booking.nights}{" "}
                  {booking.nights === 1 ? "night" : "nights"}
                </p>
                <p className="mt-1 text-sm">{booking.note}</p>
              </div>
              <div className="col-start-2 mt-3 sm:col-start-3 sm:mt-0 sm:self-center">
                {here ? (
                  <p className="text-sm text-(--accent)">Checked in</p>
                ) : (
                  <Button onClick={() => onCheckIn(booking)}>
                    Check in<span className="sr-only"> {booking.guest}</span>
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <Progress
        className="mt-10 max-w-md"
        label="Rooms taken tonight"
        value={Math.round((occupied / rooms.length) * 100)}
        format={() => `${occupied} of ${rooms.length}`}
        note="Quiraing is free once Bea Corrin leaves"
      />
    </section>
  );
}
