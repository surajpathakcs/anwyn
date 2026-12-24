// A room, the messages and the photographs.
/* eslint-disable @next/next/no-img-element -- small local samples */
import { dayName, leaves, messages, photos, rooms, stays, today, type RoomId } from "./data";
import { Lines, Section } from "./parts";

export function Room({ id }: { id: RoomId }) {
  const room = rooms.find((r) => r.id === id)!;
  const booked = stays.filter((s) => s.room === id && leaves(s) > today);
  return (
    <>
      <p className="mt-2 text-muted">
        Sleeps {room.sleeps}, £{room.rate} a night. {room.about}
      </p>
      <img src={room.photo} alt="" className="mt-6 aspect-[2/1] w-full rounded-2xl object-cover" />
      <Section title="Booked">
        <Lines
          lines={booked.map((s) => ({
            lead: dayName(s.arrives),
            title: s.guest,
            detail: `Until ${dayName(leaves(s))}`,
          }))}
        />
      </Section>
      <Section title="To see to">
        <ul className="list-disc pl-5 leading-7">
          {room.jobs.map((job) => (
            <li key={job}>{job}</li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export function Messages() {
  return (
    <Section title="From guests">
      <Lines
        lines={messages.map((m) => ({
          lead: m.unread ? `${m.when}, unread` : m.when,
          title: m.from,
          detail: m.text,
        }))}
      />
    </Section>
  );
}

export function Photos() {
  return (
    <>
      <p className="mt-2 text-muted">The pictures on the website.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo) => (
          <li key={photo.src}>
            <figure>
              <img src={photo.src} alt={photo.alt} className="aspect-[4/3] w-full rounded-2xl object-cover" />
              <figcaption className="mt-2 text-muted">{photo.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  );
}
